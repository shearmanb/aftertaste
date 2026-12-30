import AppShell from "@/components/AppShell";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDistanceToNow } from "date-fns";
import { getForecast } from "@/lib/forecast-data";
import { APP_TZ } from "@/lib/dates";
import QuickRate from "@/components/QuickRate";
import { getOpenBagCards, SLIM_BEAN } from "@/lib/brews";
import { formatScore, scoreColor } from "@/lib/format";
import { DAY_MS, type Forecast } from "@/lib/forecast";

export const dynamic = "force-dynamic";

async function getRecentBrews() {
  try {
    return await prisma.brew.findMany({
      take: 5,
      orderBy: { brewedAt: "desc" },
      include: { bean: SLIM_BEAN, grindProfile: true, tastingNote: true },
    });
  } catch {
    return [];
  }
}

async function getForecastSafe(): Promise<Forecast | null> {
  try {
    return await getForecast();
  } catch {
    return null;
  }
}

function fmtDay(day: number) {
  return new Date(day * DAY_MS).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function RunwayCard({ f }: { f: Forecast }) {
  if (f.bags.length === 0 && f.planned.length === 0) return null;
  const peakDays = f.peakGapDay != null ? f.peakGapDay - f.today : null;
  const urgent = f.orderByDay != null && f.orderByDay - f.today <= 2;
  return (
    <Link
      href="/beans/schedule"
      className="at-card at-press block mt-4 px-[18px] py-[14px]"
      style={urgent ? { background: "var(--accent-soft)", borderColor: "var(--accent-line)" } : undefined}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="at-eyebrow mb-1">Bean runway</p>
          <p className="text-[15px] font-bold" style={{ color: "var(--text-1)" }}>
            {peakDays == null ? `${f.days.length}+ days` : peakDays === 0 ? "No peak coffee today" : `${peakDays} day${peakDays === 1 ? "" : "s"}`}
            {peakDays !== 0 && <span className="font-medium" style={{ color: "var(--text-3)" }}> of peak coffee</span>}
          </p>
        </div>
        <div className="text-right shrink-0">
          {f.orderByDay == null ? (
            <p className="text-[13px] font-semibold" style={{ color: "var(--good)" }}>Covered</p>
          ) : (
            <p className="text-[13px] font-semibold" style={{ color: urgent ? "var(--accent-bright)" : "var(--text-2)" }}>
              {f.orderByDay <= f.today ? "Order now" : `Order by ${fmtDay(f.orderByDay)}`}
            </p>
          )}
          <p className="at-link">Schedule →</p>
        </div>
      </div>
    </Link>
  );
}

function CupMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V8Z" />
      <path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" />
      <path d="M9 4c0 1 1 1.5 1 2.5M12 4c0 1 1 1.5 1 2.5" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function QAIcon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const QA_ICONS: Record<string, string> = {
  producers: "M4 20V8l8-4 8 4v12M9 20v-6h6v6",
  grind: "M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2 2M15.5 15.5l2 2M6.5 17.5l2-2M15.5 8.5l2-2",
  stats: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  compare: "M7 7h12l-3-3M17 17H5l3 3",
  control: "M4 7h16M4 12h10M4 17h16M16 10v4",
  schedule: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h3M13 17h3",
};

export default async function DashboardPage() {
  const [recentBrews, forecast, openBags] = await Promise.all([
    getRecentBrews(), getForecastSafe(), getOpenBagCards().catch(() => []),
  ]);
  const unrated = recentBrews.filter((b) => !b.tastingNote);

  const quickAccess = [
    { href: "/beans/schedule", label: "Schedule", icon: "schedule" },
    { href: "/profiles/grind", label: "Gear", icon: "grind" },
    { href: "/producers", label: "Producers", icon: "producers" },
    { href: "/stats", label: "Statistics", icon: "stats" },
    { href: "/compare", label: "Compare", icon: "compare" },
    { href: "/admin", label: "Control Panel", icon: "control" },
  ];

  return (
    <AppShell>
      <header className="flex items-center justify-between pt-3 pb-1">
        <div className="flex items-center gap-3">
          <span className="at-mark"><CupMark /></span>
          <span
            className="text-[23px] font-extrabold"
            style={{ letterSpacing: "-0.03em" }}
          >
            Aftertaste
          </span>
        </div>
        <Link href="/brew/new" aria-label="Log new brew" className="at-add-btn">
          <PlusIcon />
        </Link>
      </header>

      {openBags.length > 0 && (
        <section className="mt-5">
          {openBags.map((bag) => (
            <Link key={bag.id} href={`/brew/new?bag=${bag.id}`} className="at-card at-press flex items-center justify-between gap-3 mb-[9px] px-[18px] py-[13px]">
              <div className="min-w-0">
                <p className="text-[15.5px] font-bold leading-tight truncate" style={{ letterSpacing: "-0.01em" }}>{bag.title}</p>
                <p className="font-mono-plex text-[11.5px] text-ink-3 mt-1.5 leading-relaxed">
                  {[bag.setup ?? "First brew from this bag", bag.daysOffRoast != null && `${bag.daysOffRoast}d off roast`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="at-chip active shrink-0">Brew</span>
            </Link>
          ))}
          <Link href="/bags/new" className="at-link inline-block mt-1 mx-[2px]">+ New bag</Link>
        </section>
      )}
      {openBags.length === 0 && (
        <Link href="/bags/new" className="at-card at-press flex items-center justify-between gap-3 mt-5 px-[18px] py-[14px]">
          <div>
            <p className="text-[15.5px] font-bold">No bags on hand</p>
            <p className="font-mono-plex text-[11.5px] text-ink-3 mt-1">Add the bag you&apos;re about to open</p>
          </div>
          <span className="at-chip active shrink-0">+ Bag</span>
        </Link>
      )}

      {unrated.length > 0 && (
        <QuickRate
          key={unrated[0].id}
          brewId={unrated[0].id}
          title={`${unrated[0].bean.producer.name} — ${unrated[0].bean.name}`}
          when={`grind ${unrated[0].grindProfile.setting} · ${formatDistanceToNow(new Date(unrated[0].brewedAt), { addSuffix: true })}`}
          others={unrated.length - 1}
        />
      )}

      {forecast && <RunwayCard f={forecast} />}

      <section>
        <div className="flex items-baseline justify-between mt-[30px] mx-[2px] mb-[13px]">
          <span className="at-eyebrow">Recent Brews</span>
          <Link href="/brews" className="at-link">See all</Link>
        </div>

        {recentBrews.length === 0 ? (
          <div
            className="at-card text-center py-12"
            style={{ color: "var(--text-3)" }}
          >
            <p className="text-4xl mb-3">☕</p>
            <p className="font-medium" style={{ color: "var(--text-2)" }}>No brews yet</p>
            <p className="text-sm mt-1">Tap + to log your first brew</p>
          </div>
        ) : (
          <div>
            {recentBrews.map((brew) => {
              const title = `${brew.bean.producer.name} — ${brew.bean.name}`;
              const score = brew.tastingNote?.overallScore;
              const flavorTag = brew.tastingNote?.flavorTags?.[0];
              return (
                <Link
                  key={brew.id}
                  href={`/brew/${brew.id}`}
                  className="at-card at-press flex items-stretch justify-between mb-[11px] px-[18px] py-4"
                >
                  <div className="min-w-0 flex flex-col gap-[7px]">
                    <p
                      className="text-[16px] font-bold leading-tight truncate"
                      style={{ letterSpacing: "-0.01em", color: "var(--text-1)" }}
                    >
                      {title}
                    </p>
                    <div className="flex items-center gap-[9px]">
                      <span
                        className="font-mono-plex text-[11.5px]"
                        style={{ color: "var(--text-3)", letterSpacing: "0.02em" }}
                      >
                        {formatDistanceToNow(new Date(brew.brewedAt), { addSuffix: true })}
                      </span>
                      {flavorTag && <span className="at-tag">{flavorTag}</span>}
                    </div>
                  </div>
                  <div className="ml-3 shrink-0 flex flex-col items-end justify-between">
                    {typeof score === "number" ? (
                      <>
                        <div className="flex items-baseline gap-1">
                          <span
                            className="font-mono-plex text-[26px] font-semibold leading-none"
                            style={{ color: scoreColor(score) }}
                          >
                            {formatScore(score)}
                          </span>
                          <span
                            className="font-mono-plex text-[12px]"
                            style={{ color: "var(--text-3)" }}
                          >
                            /10
                          </span>
                        </div>
                        <div className="at-score-meter mt-2">
                          <span style={{ width: `${Math.min(100, (score / 10) * 100)}%` }} />
                        </div>
                      </>
                    ) : (
                      <span className="at-tag neutral">unrated</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-baseline justify-between mt-[30px] mx-[2px] mb-[13px]">
          <span className="at-eyebrow">Quick Access</span>
        </div>
        <div className="grid grid-cols-2 gap-[11px]">
          {quickAccess.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="at-card at-press flex items-center gap-3 p-[15px]"
            >
              <span className="at-qa-icon">
                <QAIcon d={QA_ICONS[item.icon]} />
              </span>
              <span
                className="text-[13.5px] font-semibold"
                style={{ letterSpacing: "-0.01em", color: "var(--text-1)" }}
              >
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="fixed bottom-24 right-3 z-10">
        <details className="group">
          <summary className="list-none cursor-pointer text-right">
            <span
              className="text-base select-none"
              style={{ color: "var(--text-3)" }}
            >
              ·
            </span>
          </summary>
          <p
            className="font-mono-plex text-[10px] text-right mt-0.5 rounded px-1.5 py-0.5"
            style={{
              color: "var(--text-3)",
              background: "oklch(0.10 0.004 58 / 0.8)",
            }}
          >
            {process.env.NEXT_PUBLIC_COMMIT_SHA}
            {" · "}
            {process.env.NEXT_PUBLIC_BUILD_TIME
              ? new Date(process.env.NEXT_PUBLIC_BUILD_TIME).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: APP_TZ })
              : "—"}
          </p>
        </details>
      </div>
    </AppShell>
  );
}
