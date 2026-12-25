import { prisma } from "@/lib/prisma";
import type { BrewCreate, BrewPatch, Tasting } from "@/lib/schemas";
import type { BrewFormOptions, BrewFormValues, BrewHistory, Pour, Setup } from "@/lib/types";
import { daysSince, toDateInput, toDateTimeInput } from "@/lib/dates";
import { pickBag, setupFor } from "@/lib/brew-form";

// Every brew read and write goes through this file.

/** Bean photos are stored inline and can be large, so lists leave them out. */
export const SLIM_BEAN = { omit: { imageUrl: true }, include: { producer: true } } as const;

const toDate = (v: string | null | undefined) => (v ? new Date(v) : v);

/** The next "brew # from this bag", even if earlier brews were deleted. */
const nextIndex = (brews: { bagBrewIndex: number | null }[]) =>
  Math.max(brews.length, ...brews.map((b) => b.bagBrewIndex ?? 0)) + 1;

/** A grind is just a number on the dial: reuse the saved one with that number, or save it. */
async function grindIdFor(setting: number) {
  const s = Math.round(setting * 100) / 100;
  const found = await prisma.grindProfile.findFirst({
    where: { setting: { gte: s - 0.005, lte: s + 0.005 } },
    orderBy: { id: "asc" },
  });
  return (found ?? (await prisma.grindProfile.create({ data: { name: String(s), setting: s } }))).id;
}

async function prepare<T extends BrewPatch>({ grindSetting, ...input }: T) {
  const data = {
    ...input,
    grindProfileId: input.grindProfileId ?? (grindSetting != null ? await grindIdFor(grindSetting) : undefined),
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
  const data = await prepare(input);
  if (!data.grindProfileId) throw new Error("A brew needs a grind setting.");
  return prisma.brew.create({ data: { ...data, grindProfileId: data.grindProfileId }, select: { id: true } });
}

export async function updateBrew(id: string, input: BrewPatch) {
  return prisma.brew.update({ where: { id }, data: await prepare(input), select: { id: true } });
}

export async function saveTasting(brewId: string, { brewIssues, miscVars, ...note }: Tasting) {
  const data = { ...note, flavorTags: [...note.confirmedTags, ...note.bonusTags] };
  await prisma.$transaction([
    prisma.tastingNote.upsert({ where: { brewId }, create: { ...data, brewId }, update: data }),
    // undefined leaves that column as it is
    prisma.brew.update({ where: { id: brewId }, data: { brewIssues, miscVars } }),
  ]);
}

export async function getOptionValues(category: string) {
  const rows = await prisma.dropdownOption.findMany({ where: { category }, orderBy: { value: "asc" } });
  return rows.map((r) => r.value);
}

type SetupSource = {
  grindProfileId: string;
  aidenProfileId: string;
  waterProfileId: string | null;
  filterProfileId: string | null;
  actualCoffeeG: number | null;
  grindProfile: { setting: number };
};

const toSetup = (b: SetupSource): Setup => ({
  grindProfileId: b.grindProfileId,
  grindSetting: b.grindProfile.setting,
  aidenProfileId: b.aidenProfileId,
  waterProfileId: b.waterProfileId,
  filterProfileId: b.filterProfileId,
  actualCoffeeG: b.actualCoffeeG,
});

/** What each bag and bean was last brewed with, and how the last rated one went. */
export async function getBrewHistory(): Promise<BrewHistory> {
  const brews = await prisma.brew.findMany({
    orderBy: { brewedAt: "desc" },
    take: 500,
    select: {
      id: true, beanId: true, beanBagId: true,
      grindProfileId: true, aidenProfileId: true, waterProfileId: true, filterProfileId: true, actualCoffeeG: true,
      grindProfile: { select: { setting: true } },
      aidenProfile: { select: { name: true } },
      tastingNote: { select: { overallScore: true, strength: true, changesToMake: true } },
    },
  });

  const history: BrewHistory = { latest: null, byBag: {}, byBean: {}, rated: {}, bagOrder: [] };
  for (const b of brews) {
    const setup = toSetup(b);
    history.latest ??= setup;
    history.byBean[b.beanId] ??= setup;
    if (b.beanBagId && !history.byBag[b.beanBagId]) {
      history.byBag[b.beanBagId] = setup;
      history.bagOrder.push(b.beanBagId);
    }
    if (b.tastingNote) {
      history.rated[b.beanId] ??= {
        brewId: b.id,
        score: b.tastingNote.overallScore,
        strength: b.tastingNote.strength,
        note: b.tastingNote.changesToMake,
        grindSetting: b.grindProfile.setting,
        recipe: b.aidenProfile.name,
      };
    }
  }
  return history;
}

/** Bags on hand for Home, most recently brewed first, each with the setup it will load. */
export async function getOpenBagCards() {
  const [bags, history, aidens] = await Promise.all([
    prisma.beanBag.findMany({
      where: { status: "IN_HAND", exhaustedOn: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, beanId: true, roastedOn: true,
        bean: { select: { name: true, producer: { select: { name: true } } } },
      },
    }),
    getBrewHistory(),
    prisma.aidenProfile.findMany({ select: { id: true, name: true } }),
  ]);
  const rank = (id: string) => (history.bagOrder.indexOf(id) + 1) || Infinity;

  return bags.sort((a, b) => rank(a.id) - rank(b.id)).map((bag) => {
    const setup = setupFor(history, bag.id, bag.beanId);
    return {
      id: bag.id,
      title: `${bag.bean.producer.name} — ${bag.bean.name}`,
      setup: setup && [
        `${setup.grindSetting}`,
        aidens.find((a) => a.id === setup.aidenProfileId)?.name,
        setup.actualCoffeeG != null && `${setup.actualCoffeeG}g`,
      ].filter(Boolean).join(" · "),
      daysOffRoast: bag.roastedOn ? daysSince(bag.roastedOn) : null,
    };
  });
}

export async function getBrewFormOptions(): Promise<BrewFormOptions> {
  const [waters, filters, beans, bags, grinds, aidens, producers, roastLevels, processes, miscVars, history] = await Promise.all([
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
    getBrewHistory(),
  ]);

  return {
    waters, filters, beans, grinds, producers, roastLevels, processes, miscVars, history,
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

/**
 * Starting values for a new brew. `bag` loads that bag's own last setup,
 * `from` copies one brew, and with neither it copies the latest brew.
 */
export async function getNewBrewValues(
  { from, bag: bagId }: { from?: string; bag?: string },
  options: BrewFormOptions,
): Promise<BrewFormValues> {
  const withGrind = { include: { grindProfile: { select: { setting: true } } } } as const;
  const chosen = bagId ? options.bags.find((b) => b.id === bagId && !b.exhaustedOn) : undefined;
  const source = chosen ? null
    : from ? await prisma.brew.findUnique({ where: { id: from }, ...withGrind })
    : await prisma.brew.findFirst({ orderBy: { brewedAt: "desc" }, ...withGrind });

  const beanId = chosen?.beanId ?? source?.beanId ?? null;
  const bag = chosen ?? pickBag(options.bags, beanId, source?.beanBagId ?? null);
  const setup = source ? toSetup(source) : setupFor(options.history, bag?.id ?? null, beanId) ?? options.history.latest;

  const only = <T extends { id: string }>(list: T[]) => (list.length === 1 ? list[0] : null);
  const aidenProfileId = setup?.aidenProfileId ?? only(options.aidens)?.id ?? null;
  const coffee = setup?.actualCoffeeG ?? options.aidens.find((a) => a.id === aidenProfileId)?.coffeeG;
  const grindSetting = setup?.grindSetting ?? only(options.grinds)?.setting;

  return {
    beanId,
    beanBagId: bag?.id ?? null,
    bagBrewIndex: bag ? String(bag.nextIndex) : "",
    waterProfileId: setup ? setup.waterProfileId : only(options.waters)?.id ?? null,
    filterProfileId: setup ? setup.filterProfileId : only(options.filters)?.id ?? null,
    grindProfileId: setup?.grindProfileId ?? only(options.grinds)?.id ?? null,
    grindSetting: grindSetting != null ? String(grindSetting) : "",
    aidenProfileId,
    actualCoffeeG: coffee != null ? String(coffee) : "",
    // Loose dates only carry over when the last brew wasn't from a tracked bag.
    roastedOn: !bag && source && !source.beanBagId ? toDateInput(source.roastedOn) : "",
    openedOn: !bag && source && !source.beanBagId ? toDateInput(source.openedOn) : "",
    brewedAt: toDateTimeInput(new Date()),
    miscVars: [],
  };
}

export async function getEditBrewValues(id: string): Promise<BrewFormValues | null> {
  const brew = await prisma.brew.findUnique({ where: { id }, include: { grindProfile: { select: { setting: true } } } });
  if (!brew) return null;
  return {
    beanId: brew.beanId,
    beanBagId: brew.beanBagId,
    bagBrewIndex: brew.bagBrewIndex != null ? String(brew.bagBrewIndex) : "",
    waterProfileId: brew.waterProfileId,
    filterProfileId: brew.filterProfileId,
    grindProfileId: brew.grindProfileId,
    grindSetting: String(brew.grindProfile.setting),
    aidenProfileId: brew.aidenProfileId,
    actualCoffeeG: brew.actualCoffeeG != null ? String(brew.actualCoffeeG) : "",
    roastedOn: toDateInput(brew.roastedOn),
    openedOn: toDateInput(brew.openedOn),
    brewedAt: toDateTimeInput(brew.brewedAt),
    miscVars: brew.miscVars,
  };
}
