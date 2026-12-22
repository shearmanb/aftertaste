import Link from "next/link";
import AppShell from "@/components/AppShell";
import { AddButton, Empty, PageHeader } from "@/components/ui";
import { momentDate } from "@/lib/dates";
import { formatScore, scoreColor } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CupsPage() {
  const cups = await prisma.outsideCup.findMany({
    orderBy: { visitedAt: "desc" },
    include: { bean: { select: { name: true, producer: { select: { name: true } } } } },
  });

  return (
    <AppShell>
      <PageHeader title="Brews" sub={`${cups.length} café ${cups.length === 1 ? "visit" : "visits"}`} action={<AddButton label="Log a café cup" href="/outside-cup/new" />} />
      <div className="flex gap-2 mt-5 mb-5">
        <Link href="/brews" className="at-chip">Home Brews</Link>
        <Link href="/outside-cups" className="at-chip active">Café Visits</Link>
      </div>
      {cups.length === 0 && (
        <Empty title="No café cups yet"><Link href="/outside-cup/new" className="at-link">Log your first →</Link></Empty>
      )}
      {cups.map((cup) => (
        <Link key={cup.id} href={`/outside-cup/${cup.id}`} className="at-card at-press flex items-center justify-between gap-3 mb-[11px] px-[18px] py-4">
          <div className="min-w-0">
            <p className="text-[16px] font-bold leading-tight tracking-[-0.01em] truncate">{cup.location}</p>
            <p className="font-mono-plex text-[11.5px] text-ink-3 mt-1.5 truncate">{[momentDate(cup.visitedAt), cup.locationNote].filter(Boolean).join(" · ")}</p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="at-tag">{cup.method}</span>
              {cup.bean && <span className="at-tag neutral">{cup.bean.producer.name} {cup.bean.name}</span>}
            </div>
          </div>
          {cup.overallScore != null && (
            <span className="font-mono-plex text-[26px] font-semibold shrink-0" style={{ color: scoreColor(cup.overallScore) }}>{formatScore(cup.overallScore)}</span>
          )}
        </Link>
      ))}
    </AppShell>
  );
}
