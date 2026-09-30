import AppShell from "@/components/AppShell";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getForecast } from "@/lib/forecast-data";
import ScheduleView from "./ScheduleView";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const [forecast, beans] = await Promise.all([
    getForecast(),
    prisma.bean.findMany({
      orderBy: [{ producer: { name: "asc" } }, { name: "asc" }],
      select: { id: true, name: true, producer: { select: { name: true } } },
    }),
  ]);

  return (
    <AppShell>
      <header className="flex items-center gap-3 pt-3 pb-4">
        <Link href="/beans" className="at-back-btn" aria-label="Back to beans">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0">
          <h1 className="text-[21px] font-extrabold" style={{ letterSpacing: "-0.02em" }}>Bean Schedule</h1>
          <p className="text-[12.5px]" style={{ color: "var(--text-3)" }}>Freshness windows &amp; what to buy next</p>
        </div>
      </header>
      <ScheduleView
        forecast={forecast}
        beans={beans.map((b) => ({ id: b.id, label: `${b.producer.name} — ${b.name}` }))}
      />
    </AppShell>
  );
}
