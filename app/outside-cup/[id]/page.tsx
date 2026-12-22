import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/AppShell";
import DeleteButton from "@/components/DeleteButton";
import { PageHeader, Row } from "@/components/ui";
import { momentDateTime } from "@/lib/dates";
import { formatScore } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function CupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cup = await prisma.outsideCup.findUnique({
    where: { id },
    include: { bean: { select: { name: true, producer: { select: { name: true } } } } },
  });
  if (!cup) notFound();

  return (
    <AppShell>
      <PageHeader back="/outside-cups" title={cup.location} sub={cup.locationNote}
        action={<Link href={`/outside-cup/${id}/edit`} className="at-chip">Edit</Link>} />
      <div className="space-y-4 mt-5">
        {(cup.overallScore != null || cup.notes) && (
          <div className="at-card p-5">
            {cup.overallScore != null && (
              <p className="font-mono-plex"><span className="text-[42px] font-semibold leading-none text-accent-bright">{formatScore(cup.overallScore)}</span><span className="text-ink-3 text-sm"> /10</span></p>
            )}
            {cup.notes && <p className="text-[15px] text-ink-2 mt-3 first:mt-0 whitespace-pre-wrap">{cup.notes}</p>}
          </div>
        )}
        <div className="at-card p-5">
          <Row k="When" v={momentDateTime(cup.visitedAt)} />
          <Row k="Drink" v={cup.method} />
          <Row k="Bean" v={cup.bean ? `${cup.bean.producer.name} — ${cup.bean.name}` : "Not sure"} />
        </div>
        <DeleteButton url={`/api/outside-cups/${id}`} noun="cup" next="/outside-cups" />
      </div>
    </AppShell>
  );
}
