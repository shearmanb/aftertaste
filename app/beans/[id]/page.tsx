import AppShell from "@/components/AppShell";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Empty, PageHeader, Row } from "@/components/ui";
import { daysSince, momentDate } from "@/lib/dates";
import BeanBagManager from "./BeanBagManager";

export const dynamic = "force-dynamic";

export default async function BeanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const bean = await prisma.bean.findUnique({
    where: { id },
    include: {
      producer: true,
      bags: {
        orderBy: { createdAt: "desc" },
        include: {
          brews: {
            orderBy: [{ bagBrewIndex: "asc" }, { brewedAt: "asc" }],
            select: {
              id: true,
              actualCoffeeG: true,
              bagBrewIndex: true,
              brewedAt: true,
              aidenProfile: { select: { coffeeG: true } },
              tastingNote: { select: { overallScore: true } },
            },
          },
        },
      },
      brews: {
        orderBy: { brewedAt: "desc" },
        include: {
          beanBag: true,
          grindProfile: true,
          aidenProfile: true,
          tastingNote: { select: { overallScore: true, wouldBrewAgain: true } },
        },
      },
    },
  });

  if (!bean) notFound();

  return (
    <AppShell>
      <PageHeader back="/beans" title={bean.producer.name} sub={bean.name} />
      <div className="h-5" />

      {bean.imageUrl && (
        <img src={bean.imageUrl} alt={bean.name} className="w-full h-48 object-cover rounded-[22px] mb-4" />
      )}

      <div className="at-card p-5 mb-4">
        <p className="at-eyebrow mb-3">Details</p>
        <Row k="Producer" v={bean.producer.name} />
        <Row k="Name" v={bean.name} />
        {bean.region && <Row k="Region" v={bean.region} />}
        {bean.process && <Row k="Process" v={bean.process} />}
        <Row k="Roast" v={bean.roastLevel} />
        {bean.tastingNotes.length > 0 && (
          <div className="flex justify-between items-start pt-1">
            <span className="text-ink-3 text-sm">Bag notes</span>
            <div className="flex flex-wrap gap-1 justify-end max-w-[60%]">
              {bean.tastingNotes.map((n) => (
                <span key={n} className="bg-accent-soft text-accent-bright text-xs px-2 py-0.5 rounded-full">{n}</span>
              ))}
            </div>
          </div>
        )}
        {bean.notes && <p className="text-ink-3 text-xs italic pt-1">{bean.notes}</p>}
        {bean.productUrl && (
          <a href={bean.productUrl} target="_blank" rel="noopener noreferrer" className="block text-accent-bright text-xs hover:text-accent-bright pt-1">
            Product page →
          </a>
        )}
      </div>

      <BeanBagManager beanId={bean.id} initialBags={bean.bags.map((bag) => ({
        id: bag.id,
        beanId: bag.beanId,
        status: bag.status,
        roastedOn: bag.roastedOn?.toISOString() ?? null,
        purchasedOn: bag.purchasedOn?.toISOString() ?? null,
        openedOn: bag.openedOn?.toISOString() ?? null,
        exhaustedOn: bag.exhaustedOn?.toISOString() ?? null,
        weightG: bag.weightG ?? null,
        notes: bag.notes ?? null,
        brewCount: bag.brews.length,
        gramsUsed: bag.brews.reduce((sum, b) => sum + (b.actualCoffeeG ?? b.aidenProfile.coffeeG), 0),
        brews: bag.brews.map((b) => ({
          id: b.id,
          brewedAt: b.brewedAt.toISOString(),
          bagBrewIndex: b.bagBrewIndex ?? null,
          overallScore: b.tastingNote?.overallScore ?? null,
        })),
      }))} />

      <div className="mt-4">
        <div className="flex items-center justify-between mb-3">
          <p className="at-eyebrow">
            All Brews <span className="text-ink-3 font-normal normal-case">({bean.brews.length})</span>
          </p>
          <Link href={`/brew/new?bean=${id}`} className="text-accent-bright text-xs hover:text-accent-bright">+ New brew</Link>
        </div>

        {bean.brews.length === 0 ? (
          <Empty title="No brews from this bean yet" />
        ) : (
          <div className="space-y-2">
            {bean.brews.map((brew) => {
              const roastedOn = brew.beanBag?.roastedOn ?? brew.roastedOn;
              const daysFromRoast = roastedOn
                ? daysSince(roastedOn, brew.brewedAt)
                : null;
              return (
                <Link key={brew.id} href={`/brew/${brew.id}`}
                  className="at-card at-press block p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-ink text-sm font-medium">{momentDate(brew.brewedAt)}</p>
                        {brew.bagBrewIndex != null && (
                          <span className="bg-accent-soft text-accent-bright text-[10px] px-1.5 py-0.5 rounded-full border border-accent-line">
                            Brew #{brew.bagBrewIndex}
                          </span>
                        )}
                      </div>
                      <p className="text-ink-3 text-xs">
                        Grind {brew.grindProfile.setting} · {brew.aidenProfile.name}
                        {daysFromRoast != null && <span className="text-ink-3"> · {daysFromRoast}d from roast</span>}
                      </p>
                    </div>
                    {brew.tastingNote ? (
                      <div className="text-right shrink-0">
                        <span className="text-accent-bright font-bold">{brew.tastingNote.overallScore}</span>
                        <span className="text-ink-3 text-xs">/10</span>
                        {brew.tastingNote.wouldBrewAgain && (
                          <p className="text-good text-[10px]">again ✓</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-ink-3 text-xs shrink-0">unrated</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
