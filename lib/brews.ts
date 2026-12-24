import { prisma } from "@/lib/prisma";
import type { BrewCreate, BrewPatch, Tasting } from "@/lib/schemas";
import type { BeanHistory, BrewFormOptions, BrewFormValues, Pour, QuickBrew } from "@/lib/types";
import { toDateInput, toDateTimeInput } from "@/lib/dates";
import { pickBag, setupValues } from "@/lib/brew-form";
import { formatScore } from "@/lib/format";
import { beanHistories } from "@/lib/suggest";

// Every brew read and write goes through this file.

/** Bean photos are stored inline and can be large, so lists leave them out. */
export const SLIM_BEAN = { omit: { imageUrl: true }, include: { producer: true } } as const;

const toDate = (v: string | null | undefined) => (v ? new Date(v) : v);

/** The next "brew # from this bag", even if earlier brews were deleted. */
const nextIndex = (brews: { bagBrewIndex: number | null }[]) =>
  Math.max(brews.length, ...brews.map((b) => b.bagBrewIndex ?? 0)) + 1;

async function prepare<T extends BrewPatch>(input: T) {
  const data = {
    ...input,
    roastedOn: toDate(input.roastedOn),
    openedOn: toDate(input.openedOn),
    brewedAt: input.brewedAt ? new Date(input.brewedAt) : undefined,
  };
  if (input.beanBagId) {
    const bag = await prisma.beanBag.findUnique({
      where: { id: input.beanBagId },
      select: { beanId: true, brews: { select: { bagBrewIndex: true } } },
    });
    if (!bag) throw new Error("That bag no longer exists.");
    data.beanId = bag.beanId;
    data.bagBrewIndex ??= nextIndex(bag.brews);
  } else if (input.beanBagId === null) {
    data.bagBrewIndex = null;
  }
  return data;
}

export async function createBrew(input: BrewCreate) {
  return prisma.brew.create({ data: await prepare(input), select: { id: true } });
}

export async function updateBrew(id: string, input: BrewPatch) {
  return prisma.brew.update({ where: { id }, data: await prepare(input), select: { id: true } });
}

export async function saveTasting(brewId: string, { brewIssues, miscVars, ...note }: Tasting) {
  const data = { ...note, flavorTags: [...note.confirmedTags, ...note.bonusTags] };
  await prisma.$transaction([
    prisma.tastingNote.upsert({ where: { brewId }, create: { ...data, brewId }, update: data }),
    prisma.brew.update({ where: { id: brewId }, data: { brewIssues, miscVars } }),
  ]);
}

export async function getOptionValues(category: string) {
  const rows = await prisma.dropdownOption.findMany({ where: { category }, orderBy: { value: "asc" } });
  return rows.map((r) => r.value);
}

async function getHistories(beanIds?: string[]): Promise<Record<string, BeanHistory>> {
  return beanHistories(await prisma.brew.findMany({
    where: beanIds && { beanId: { in: beanIds } },
    select: {
      beanId: true, brewedAt: true, grindProfileId: true, aidenProfileId: true, waterProfileId: true, filterProfileId: true, actualCoffeeG: true,
      grindProfile: { select: { setting: true } },
      aidenProfile: { select: { name: true, coffeeG: true } },
      tastingNote: { select: { overallScore: true, changesToMake: true } },
    },
  }));
}

/** Beans with a bag on the go, most recently used first, each ready to log in one tap. */
export async function getQuickBrews(limit = 4): Promise<QuickBrew[]> {
  const bags = await prisma.beanBag.findMany({
    where: { status: "IN_HAND", exhaustedOn: null, OR: [{ openedOn: { not: null } }, { brews: { some: {} } }] },
    select: {
      id: true, beanId: true, openedOn: true,
      bean: { select: { name: true, producer: { select: { name: true } } } },
      brews: { select: { brewedAt: true }, orderBy: { brewedAt: "desc" }, take: 1 },
    },
  });
  const lastUsed = (b: (typeof bags)[number]) => (b.brews[0]?.brewedAt ?? b.openedOn)?.getTime() ?? 0;
  // One card per bean: with two bags open, the one used last.
  const byBean = new Map<string, (typeof bags)[number]>();
  for (const b of bags.sort((a, z) => lastUsed(z) - lastUsed(a))) if (!byBean.has(b.beanId)) byBean.set(b.beanId, b);
  const picks = [...byBean.values()].slice(0, limit);
  const histories = await getHistories(picks.map((b) => b.beanId));

  return picks.map((b) => {
    const h = histories[b.beanId];
    const setup = h?.best ?? h?.last;
    return {
      beanId: b.beanId,
      title: `${b.bean.producer.name} — ${b.bean.name}`,
      setup: !setup ? "Not brewed yet" : `${setup.score != null ? `Best ${formatScore(setup.score)}` : "Last"} · ${setup.label}`,
      change: h?.change ? `${h.change.text} (from grind ${h.change.grind})` : null,
      body: setup ? {
        beanId: b.beanId, beanBagId: b.id,
        grindProfileId: setup.grindProfileId, aidenProfileId: setup.aidenProfileId,
        waterProfileId: setup.waterProfileId, filterProfileId: setup.filterProfileId,
        actualCoffeeG: setup.coffeeG,
      } : null,
    };
  });
}

export async function getBrewFormOptions(): Promise<BrewFormOptions> {
  const [waters, filters, beans, bags, grinds, aidens, producers, roastLevels, processes, miscVars, histories] = await Promise.all([
    prisma.waterProfile.findMany({ orderBy: { brand: "asc" } }),
    prisma.filterProfile.findMany({ orderBy: { name: "asc" } }),
    prisma.bean.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true, name: true, roastLevel: true, region: true, process: true,
        producer: { select: { id: true, name: true } },
      },
    }),
    // Buy-list bags aren't here yet, so they can't be brewed from.
    prisma.beanBag.findMany({
      where: { status: { not: "PLANNED" } },
      orderBy: { createdAt: "desc" },
      include: { brews: { select: { bagBrewIndex: true } } },
    }),
    prisma.grindProfile.findMany({ orderBy: { setting: "asc" } }),
    prisma.aidenProfile.findMany({ orderBy: { name: "asc" } }),
    prisma.producer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getOptionValues("roastLevel"),
    getOptionValues("process"),
    getOptionValues("miscVar"),
    getHistories(),
  ]);

  return {
    waters, filters, beans, grinds, producers, roastLevels, processes, miscVars, histories,
    aidens: aidens.map((a) => ({ ...a, pours: (Array.isArray(a.pours) ? a.pours : []) as unknown as Pour[] })),
    bags: bags.map((b) => ({
      id: b.id,
      beanId: b.beanId,
      status: b.status,
      roastedOn: b.roastedOn?.toISOString() ?? null,
      openedOn: b.openedOn?.toISOString() ?? null,
      exhaustedOn: b.exhaustedOn?.toISOString() ?? null,
      weightG: b.weightG,
      nextIndex: nextIndex(b.brews),
    })),
  };
}

/** Starting values for a new brew: copied from `fromId`, or the best setup for `forBean`, or the latest brew. */
export async function getNewBrewValues(
  { from: fromId, bean: forBean }: { from?: string; bean?: string }, options: BrewFormOptions,
): Promise<BrewFormValues> {
  const source = fromId
    ? await prisma.brew.findUnique({ where: { id: fromId } })
    : await prisma.brew.findFirst({ orderBy: { brewedAt: "desc" } });

  const beanId = source?.beanId ?? null;
  const bag = pickBag(options.bags, beanId, source?.beanBagId ?? null);
  const only = <T extends { id: string }>(list: T[]) => (list.length === 1 ? list[0].id : null);
  const aidenProfileId = source?.aidenProfileId ?? only(options.aidens);
  const coffee = source?.actualCoffeeG ?? options.aidens.find((a) => a.id === aidenProfileId)?.coffeeG;

  const base: BrewFormValues = {
    beanId,
    beanBagId: bag?.id ?? null,
    bagBrewIndex: bag ? String(bag.nextIndex) : "",
    waterProfileId: source ? source.waterProfileId : only(options.waters),
    filterProfileId: source ? source.filterProfileId : only(options.filters),
    grindProfileId: source?.grindProfileId ?? only(options.grinds),
    aidenProfileId,
    actualCoffeeG: coffee != null ? String(coffee) : "",
    // Loose dates only carry over when the last brew wasn't from a tracked bag.
    roastedOn: !bag && !source?.beanBagId ? toDateInput(source?.roastedOn) : "",
    openedOn: !bag && !source?.beanBagId ? toDateInput(source?.openedOn) : "",
    brewedAt: toDateTimeInput(new Date()),
    miscVars: [],
  };
  if (fromId || !forBean || !options.beans.some((b) => b.id === forBean)) return base;

  const history = options.histories[forBean];
  const beanBag = pickBag(options.bags, forBean, source?.beanBagId ?? null);
  return {
    ...base,
    ...(history && setupValues(history.best ?? history.last)),
    beanId: forBean,
    beanBagId: beanBag?.id ?? null,
    bagBrewIndex: beanBag ? String(beanBag.nextIndex) : "",
    ...(forBean !== beanId && { roastedOn: "", openedOn: "" }),
  };
}

export async function getEditBrewValues(id: string): Promise<BrewFormValues | null> {
  const brew = await prisma.brew.findUnique({ where: { id } });
  if (!brew) return null;
  return {
    beanId: brew.beanId,
    beanBagId: brew.beanBagId,
    bagBrewIndex: brew.bagBrewIndex != null ? String(brew.bagBrewIndex) : "",
    waterProfileId: brew.waterProfileId,
    filterProfileId: brew.filterProfileId,
    grindProfileId: brew.grindProfileId,
    aidenProfileId: brew.aidenProfileId,
    actualCoffeeG: brew.actualCoffeeG != null ? String(brew.actualCoffeeG) : "",
    roastedOn: toDateInput(brew.roastedOn),
    openedOn: toDateInput(brew.openedOn),
    brewedAt: toDateTimeInput(brew.brewedAt),
    miscVars: brew.miscVars,
  };
}
