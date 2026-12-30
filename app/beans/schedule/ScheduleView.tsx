"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DAY_MS, type DayState, type Forecast, type ForecastBag, type PlannedBag } from "@/lib/forecast";

const PAST_DAYS = 7;

const PHASE_COLOR: Record<DayState, string> = {
  resting: "oklch(0.740 0.110 240 / 0.55)",
  peak: "var(--accent)",
  fading: "oklch(0.560 0.008 70 / 0.7)",
  stale: "oklch(0.560 0.008 70 / 0.3)",
  empty: "oklch(0.650 0.180 25 / 0.75)",
};

const PHASE_LABEL: Record<DayState, string> = {
  resting: "Resting",
  peak: "Peak",
  fading: "Fading",
  stale: "Stale",
  empty: "No coffee",
};

function fmt(day: number) {
  return new Date(day * DAY_MS).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function isoDay(day: number) {
  return new Date(day * DAY_MS).toISOString().split("T")[0];
}

function relDays(day: number, today: number) {
  const d = day - today;
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

async function patchBag(id: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/bean-bags/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export default function ScheduleView({ forecast, beans }: { forecast: Forecast; beans: { id: string; label: string }[] }) {
  const router = useRouter();
  const { today } = forecast;
  const start = today - PAST_DAYS;
  const end = today + forecast.days.length;
  const span = end - start;
  const pct = (day: number) => `${((Math.min(Math.max(day, start), end) - start) / span) * 100}%`;
  const width = (from: number, to: number) => {
    const a = Math.max(from, start), b = Math.min(to, end);
    return b > a ? `${((b - a) / span) * 100}%` : "0%";
  };

  const [busy, setBusy] = useState<string | null>(null);
  const [arrivingId, setArrivingId] = useState<string | null>(null);
  const [arrivalRoast, setArrivalRoast] = useState("");
  const [arrivalWeight, setArrivalWeight] = useState("");
  const [addBeanId, setAddBeanId] = useState("");
  const [addWeight, setAddWeight] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  async function run(id: string, fn: () => Promise<void>) {
    setBusy(id);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? `Failed: ${err.message}` : "Failed");
    } finally {
      setBusy(null);
    }
  }

  const markDone = (b: ForecastBag) => {
    if (!confirm(`Mark ${b.producerName} — ${b.beanName} as done?`)) return;
    run(b.id, () => patchBag(b.id, { exhaustedOn: isoDay(today) }));
  };

  const markOrdered = (p: PlannedBag) =>
    run(p.id, () => patchBag(p.id, { status: "ORDERED", orderedOn: isoDay(today), expectedArrival: isoDay(p.arrivalDay) }));

  const confirmArrived = (b: ForecastBag) =>
    run(b.id, async () => {
      await patchBag(b.id, {
        status: "IN_HAND",
        roastedOn: arrivalRoast || null,
        purchasedOn: isoDay(today),
        ...(arrivalWeight ? { weightG: parseFloat(arrivalWeight) } : {}),
      });
      setArrivingId(null);
    });

  const removePlanned = (p: PlannedBag) => {
    if (!confirm(`Remove ${p.producerName} — ${p.beanName} from your buy list?`)) return;
    run(p.id, async () => {
      const res = await fetch(`/api/bean-bags/${p.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    });
  };

  const movePlanned = (idx: number, dir: -1 | 1) => {
    const order = [...forecast.planned];
    const j = idx + dir;
    if (j < 0 || j >= order.length) return;
    [order[idx], order[j]] = [order[j], order[idx]];
    run(order[idx].id, () => Promise.all(order.map((p, i) => patchBag(p.id, { priority: i + 1 }))).then(() => {}));
  };

  const addToBuyList = () => {
    if (!addBeanId) return;
    run("add", async () => {
      const res = await fetch("/api/bean-bags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          beanId: addBeanId,
          status: "PLANNED",
          weightG: addWeight ? parseFloat(addWeight) : null,
          priority: forecast.planned.length + 1,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setAddBeanId(""); setAddWeight(""); setShowAdd(false);
    });
  };

  // Today & order-by markers, drawn inside each lane so they never cross text.
  const guides = (
    <>
      <div className="absolute -top-[3px] -bottom-[3px] w-px z-10 pointer-events-none" style={{ left: pct(today), background: "var(--text-1)", opacity: 0.7 }} />
      {forecast.orderByDay != null && forecast.orderByDay >= start && (
        <div className="absolute -top-[3px] -bottom-[3px] z-10 pointer-events-none" style={{ left: pct(forecast.orderByDay), borderLeft: "1.5px dashed var(--accent-bright)" }} />
      )}
    </>
  );

  // Rows: bags in hand/ordered by when they peak, then planned bags as "if ordered today".
  const bagRows = [...forecast.bags].sort((a, b) => (a.roastDay + a.window.restEnd) - (b.roastDay + b.window.restEnd));
  const ticks: number[] = [];
  for (let d = today; d < end - 6; d += 14) ticks.push(d);

  const peakDays = forecast.peakGapDay != null ? forecast.peakGapDay - today : null;
  const orderLate = forecast.orderByDay != null && forecast.orderByDay <= today;

  return (
    <div>
      {/* Summary */}
      <div className="at-card px-[18px] py-4 mb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="at-eyebrow mb-1">Peak coffee left</p>
            <p className="text-[28px] font-extrabold leading-none" style={{ letterSpacing: "-0.03em" }}>
              {peakDays == null ? `${forecast.days.length}+` : peakDays}
              <span className="text-[14px] font-semibold ml-1" style={{ color: "var(--text-3)" }}>days</span>
            </p>
          </div>
          <div className="text-right">
            <p className="at-eyebrow mb-1">Order by</p>
            {forecast.orderByDay == null ? (
              <p className="text-[15px] font-bold" style={{ color: "var(--good)" }}>Covered</p>
            ) : (
              <>
                <p className="text-[18px] font-bold leading-tight" style={{ color: orderLate ? "var(--accent-bright)" : "var(--text-1)" }}>
                  {orderLate ? "Order now" : fmt(forecast.orderByDay)}
                </p>
                <p className="text-[11.5px]" style={{ color: "var(--text-3)" }}>
                  {orderLate ? `was due ${fmt(forecast.orderByDay)}` : relDays(forecast.orderByDay, today)}
                </p>
              </>
            )}
          </div>
        </div>
        <p className="text-[11.5px] mt-3" style={{ color: "var(--text-3)" }}>
          ~{Math.round(forecast.dailyGrams)}g/day {forecast.rateIsDefault ? "(default — no brews in the last 4 weeks)" : "over the last 4 weeks"}
          {forecast.emptyDay != null && <> · out of beans {fmt(forecast.emptyDay)}</>}
          <br />
          {forecast.orderByBasis}
        </p>
      </div>

      {/* Map */}
      <div className="at-card px-[14px] py-4 mb-4">
        <div className="flex items-baseline justify-between mb-3 px-1">
          <span className="at-eyebrow">Freshness map</span>
          <span className="text-[11px]" style={{ color: "var(--text-3)" }}>{fmt(start)} – {fmt(end - 1)}</span>
        </div>

        <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3 px-1">
          {(["resting", "peak", "fading", "empty"] as DayState[]).map((s) => (
            <span key={s} className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--text-2)" }}>
              <span className="inline-block w-3 h-2 rounded-sm" style={{ background: PHASE_COLOR[s] }} />
              {PHASE_LABEL[s]}
            </span>
          ))}
          <span className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--text-2)" }}>
            <span className="inline-block w-px h-3" style={{ background: "var(--text-1)" }} /> Today
          </span>
          {forecast.orderByDay != null && (
            <span className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--text-2)" }}>
              <span className="inline-block h-3" style={{ borderLeft: "1.5px dashed var(--accent-bright)" }} /> Order by
            </span>
          )}
          <span className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--text-2)" }}>
            <span className="inline-block w-2 h-2 rounded-full" style={{ background: "var(--bg)", border: "2px solid var(--text-1)" }} /> Bag runs out
          </span>
        </div>

        <div className="relative">
          {/* Axis */}
          <div className="relative h-4 mb-1">
            {ticks.map((d) => (
              <span key={d} className="absolute font-mono-plex text-[9.5px] -translate-x-1/2 whitespace-nowrap"
                style={{ left: pct(d), color: d === today ? "var(--text-1)" : "var(--text-3)" }}>
                {d === today ? "Today" : fmt(d)}
              </span>
            ))}
          </div>

          {/* Coverage: what you'll be drinking each day */}
          <div className="mb-3">
            <p className="text-[10.5px] mb-1" style={{ color: "var(--text-3)" }}>What you&apos;ll be drinking</p>
            <div className="relative h-3 rounded-[4px] overflow-hidden" style={{ background: "oklch(1 0 0 / 0.04)" }}>
              {forecast.days.map((d) => (
                <div key={d.day} className="absolute top-0 bottom-0"
                  title={`${fmt(d.day)}: ${PHASE_LABEL[d.state]}`}
                  style={{ left: pct(d.day), width: width(d.day, d.day + 1), background: PHASE_COLOR[d.state] }} />
              ))}
              {guides}
            </div>
          </div>

          {bagRows.length === 0 && forecast.planned.length === 0 && (
            <p className="text-[13px] py-6 text-center" style={{ color: "var(--text-3)" }}>
              No open bags. <Link href="/bags/new" className="underline">Add a bag</Link>, or put one on your buy list below.
            </p>
          )}

          {bagRows.map((b) => {
            const roast = b.roastDay;
            const done = b.finishDay != null;
            return (
              <div key={b.id} className="py-2" style={{ borderTop: "1px solid var(--hairline)" }}>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <Link href={`/beans/${b.beanId}`} className="min-w-0 truncate text-[13px] font-semibold" style={{ color: "var(--text-1)" }}>
                    {b.producerName} — {b.beanName}
                  </Link>
                  <span className="shrink-0 text-[11px] font-mono-plex" style={{ color: "var(--text-3)" }}>
                    {b.status === "ORDERED" ? "ordered" : `${Math.round(b.gramsLeft)}g${b.weightAssumed ? "?" : ""} · ${b.daysOffRoastToday}d`}
                  </span>
                </div>
                <div className="relative h-[10px] rounded-[4px]" style={{ background: "oklch(1 0 0 / 0.03)" }}>
                  {([
                    ["resting", roast, roast + b.window.restEnd],
                    ["peak", roast + b.window.restEnd, roast + b.window.peakEnd + 1],
                    ["fading", roast + b.window.peakEnd + 1, roast + b.window.fadeEnd + 1],
                  ] as [DayState, number, number][]).map(([phase, from, to]) => (
                    <div key={phase} className="absolute top-0 bottom-0 rounded-[3px]"
                      title={`${PHASE_LABEL[phase]}: ${fmt(from)} – ${fmt(to - 1)}`}
                      style={{
                        left: pct(from), width: width(from, to), background: PHASE_COLOR[phase],
                        opacity: b.status === "ORDERED" || b.roastEstimated ? 0.55 : 1,
                      }} />
                  ))}
                  {b.arrivalDay != null && b.arrivalDay >= start && b.arrivalDay < end && (
                    <div className="absolute -top-[3px] -bottom-[3px] w-[2px] rounded" title={`Arrives ~${fmt(b.arrivalDay)}`}
                      style={{ left: pct(b.arrivalDay), background: "var(--cool)" }} />
                  )}
                  {done && b.finishDay! < end && (
                    <div className="absolute top-[1px] w-2 h-2 rounded-full -translate-x-1/2 z-20" title={`Projected empty ${fmt(b.finishDay!)}`}
                      style={{ left: pct(b.finishDay! + 1), background: "var(--bg)", border: "2px solid var(--text-1)" }} />
                  )}
                  {guides}
                </div>
                <div className="flex items-center justify-between gap-2 mt-1.5">
                  <p className="text-[11px] min-w-0" style={{ color: "var(--text-3)" }}>
                    Peak {fmt(roast + b.window.restEnd)} – {fmt(roast + b.window.peakEnd)}
                    {b.roastEstimated && " (roast date est.)"}
                    {b.status === "ORDERED" && b.arrivalDay != null && <> · arrives ~{fmt(b.arrivalDay)}</>}
                    {b.status === "IN_HAND" && (done ? <> · empty ~{fmt(b.finishDay!)}</> : null)}
                  </p>
                  {b.status === "ORDERED" ? (
                    <button disabled={busy === b.id}
                      onClick={() => { setArrivingId(arrivingId === b.id ? null : b.id); setArrivalRoast(""); setArrivalWeight(""); }}
                      className="shrink-0 text-[11.5px] font-semibold" style={{ color: "var(--accent)" }}>
                      Arrived
                    </button>
                  ) : (
                    <button disabled={busy === b.id} onClick={() => markDone(b)}
                      className="shrink-0 text-[11.5px] font-semibold" style={{ color: "var(--accent)" }}>
                      {busy === b.id ? "…" : "Mark done"}
                    </button>
                  )}
                </div>
                {arrivingId === b.id && (
                  <div className="grid grid-cols-[1fr_1fr_auto] gap-2 mt-2 items-end">
                    <label className="text-[10.5px]" style={{ color: "var(--text-3)" }}>
                      Roasted on
                      <input type="date" value={arrivalRoast} onChange={(e) => setArrivalRoast(e.target.value)} className="at-input !py-2 !text-[13px] mt-1" />
                    </label>
                    <label className="text-[10.5px]" style={{ color: "var(--text-3)" }}>
                      Bag size (g)
                      <input type="number" min="0" value={arrivalWeight} onChange={(e) => setArrivalWeight(e.target.value)} placeholder="250" className="at-input !py-2 !text-[13px] mt-1" />
                    </label>
                    <button disabled={busy === b.id} onClick={() => confirmArrived(b)}
                      className="px-3 py-2 rounded-[12px] text-[13px] font-bold"
                      style={{ background: "var(--accent)", color: "oklch(0.16 0.02 58)" }}>
                      Save
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {forecast.planned.map((p) => (
            <div key={p.id} className="py-2" style={{ borderTop: "1px solid var(--hairline)" }}>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span className="min-w-0 truncate text-[13px] font-semibold" style={{ color: "var(--text-2)" }}>
                  {p.producerName} — {p.beanName}
                </span>
                <span className="shrink-0 text-[11px] font-mono-plex" style={{ color: "var(--text-3)" }}>if ordered today</span>
              </div>
              <div className="relative h-[10px] rounded-[4px]" style={{ background: "oklch(1 0 0 / 0.03)" }}>
                <div className="absolute top-0 bottom-0 rounded-[3px]"
                  title={`Peak ${fmt(p.peakStartDay)} – ${fmt(p.peakEndDay)}`}
                  style={{ left: pct(p.peakStartDay), width: width(p.peakStartDay, p.peakEndDay + 1), border: "1.5px dashed var(--accent)" }} />
                {guides}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Buy list */}
      <div className="flex items-baseline justify-between mt-6 mx-[2px] mb-3">
        <span className="at-eyebrow">To buy</span>
        <button onClick={() => setShowAdd((v) => !v)} className="at-link">{showAdd ? "Cancel" : "+ Add"}</button>
      </div>

      {showAdd && (
        <div className="at-card px-4 py-4 mb-3 space-y-3">
          <div>
            <label className="at-field-label">Bean</label>
            <select value={addBeanId} onChange={(e) => setAddBeanId(e.target.value)} className="at-input">
              <option value="">Choose a bean…</option>
              {beans.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
            <p className="text-[11px] mt-1.5" style={{ color: "var(--text-3)" }}>
              New bean? <Link href="/beans" className="underline">Add it on the Beans page</Link> first.
            </p>
          </div>
          <div>
            <label className="at-field-label">Bag size (g, optional)</label>
            <input type="number" min="0" value={addWeight} onChange={(e) => setAddWeight(e.target.value)} placeholder="250" className="at-input" />
          </div>
          <button onClick={addToBuyList} disabled={!addBeanId || busy === "add"} className="at-cta">
            {busy === "add" ? "Adding…" : "Add to buy list"}
          </button>
        </div>
      )}

      {forecast.planned.length === 0 && !showAdd ? (
        <div className="at-card text-center py-8 text-[13px]" style={{ color: "var(--text-3)" }}>
          Nothing queued. Add the beans you want next.
        </div>
      ) : (
        forecast.planned.map((p, i) => (
          <div key={p.id} className="at-card px-4 py-3 mb-[10px]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link href={`/beans/${p.beanId}`} className="block truncate text-[14.5px] font-bold" style={{ color: "var(--text-1)" }}>
                  {i === 0 && <span className="at-tag mr-2 align-middle">next</span>}
                  {p.producerName} — {p.beanName}
                </Link>
                <p className="text-[11.5px] mt-1" style={{ color: "var(--text-3)" }}>
                  {p.roastLevel} · rest {p.window.restEnd}d · peak to day {p.window.peakEnd}
                </p>
                <p className="text-[11.5px]" style={{ color: "var(--text-2)" }}>
                  Order today → arrives ~{fmt(p.arrivalDay)}, peak {fmt(p.peakStartDay)} – {fmt(p.peakEndDay)}
                </p>
                <p className="text-[10.5px] mt-0.5" style={{ color: "var(--text-3)" }}>{p.windowBasis.join(" · ")}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <button disabled={busy != null} onClick={() => markOrdered(p)} className="text-[12px] font-semibold" style={{ color: "var(--accent)" }}>
                  Ordered
                </button>
                <div className="flex gap-2 text-[12px]" style={{ color: "var(--text-3)" }}>
                  <button disabled={i === 0 || busy != null} onClick={() => movePlanned(i, -1)} className="disabled:opacity-25" aria-label="Move up">↑</button>
                  <button disabled={i === forecast.planned.length - 1 || busy != null} onClick={() => movePlanned(i, 1)} className="disabled:opacity-25" aria-label="Move down">↓</button>
                  <button disabled={busy != null} onClick={() => removePlanned(p)} aria-label="Remove">✕</button>
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
