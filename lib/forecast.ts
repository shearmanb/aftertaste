// Coffee runway forecast. Pure functions — no DB access — so the schedule
// page and home card share one model of "when do I run out of peak coffee".
//
// Dates are handled as UTC day numbers (days since epoch), matching how the
// app stores date-only fields (new Date("yyyy-mm-dd") → UTC midnight).

import { momentDayNumber } from "@/lib/dates";
import { freshnessWindow, phaseAt, type FreshnessPhase, type FreshnessWindow } from "./freshness";

export const DAY_MS = 86_400_000;
export const HORIZON_DAYS = 60;
const DEFAULT_BAG_G = 250;
const DEFAULT_DAILY_G = 18;
const DEFAULT_SHIP_DAYS = 5;
// Most specialty roasters roast to order within a couple of days.
const ROAST_LAG_DAYS = 2;
const RATE_WINDOW_DAYS = 28;

export const toDay = (d: Date | string) => Math.floor(new Date(d).getTime() / DAY_MS);
export const fromDay = (day: number) => new Date(day * DAY_MS);

export type BagStatus = "PLANNED" | "ORDERED" | "IN_HAND";

export type ForecastBagInput = {
  id: string;
  beanId: string;
  beanName: string;
  producerName: string;
  roastLevel: string;
  process: string | null;
  producerQuality: string | null;
  shipDays: number | null;
  status: BagStatus;
  roastedOn: Date | null;
  purchasedOn: Date | null;
  openedOn: Date | null;
  orderedOn: Date | null;
  expectedArrival: Date | null;
  exhaustedOn: Date | null;
  createdAt: Date;
  weightG: number | null;
  gramsUsed: number;
  priority: number | null;
};

export type ForecastBag = {
  id: string;
  beanId: string;
  beanName: string;
  producerName: string;
  roastLevel: string;
  status: BagStatus;
  window: FreshnessWindow;
  windowBasis: string[];
  roastDay: number;
  roastEstimated: boolean;
  arrivalDay: number | null; // null once in hand
  gramsLeft: number;
  weightAssumed: boolean;
  opened: boolean;
  phaseToday: FreshnessPhase;
  daysOffRoastToday: number;
  finishDay: number | null; // projected; null = beyond horizon
};

export type PlannedBag = {
  id: string;
  beanId: string;
  beanName: string;
  producerName: string;
  roastLevel: string;
  window: FreshnessWindow;
  windowBasis: string[];
  shipDays: number;
  // If ordered today:
  arrivalDay: number;
  peakStartDay: number;
  peakEndDay: number;
};

export type DayState = FreshnessPhase | "empty";

export type Forecast = {
  today: number;
  dailyGrams: number;
  rateIsDefault: boolean;
  bags: ForecastBag[]; // in hand + ordered, not done
  planned: PlannedBag[];
  days: { day: number; state: DayState; bagId: string | null }[];
  peakGapDay: number | null; // first day without peak coffee
  emptyDay: number | null; // first day with no coffee at all
  orderByDay: number | null;
  orderByBasis: string;
};

function estimateRoastDay(b: ForecastBagInput): { day: number; estimated: boolean } {
  if (b.roastedOn) return { day: toDay(b.roastedOn), estimated: false };
  if (b.status !== "IN_HAND" && b.orderedOn) return { day: toDay(b.orderedOn) + ROAST_LAG_DAYS, estimated: true };
  // In hand with no roast date: assume it was roasted a few days before it came in.
  const ref = b.purchasedOn ?? b.openedOn ?? b.createdAt;
  return { day: toDay(ref) - 4, estimated: true };
}

const PHASE_RANK: Record<FreshnessPhase, number> = { peak: 0, fading: 1, resting: 2, stale: 3 };

export function buildForecast(
  bagInputs: ForecastBagInput[],
  recentBrews: { brewedAt: Date; grams: number }[],
  now: Date = new Date(),
): Forecast {
  const today = momentDayNumber(now);

  const recentGrams = recentBrews
    .filter((b) => momentDayNumber(b.brewedAt) > today - RATE_WINDOW_DAYS)
    .reduce((s, b) => s + b.grams, 0);
  const rateIsDefault = recentGrams === 0;
  const dailyGrams = rateIsDefault ? DEFAULT_DAILY_G : recentGrams / RATE_WINDOW_DAYS;

  const bags: ForecastBag[] = [];
  const plannedInputs: ForecastBagInput[] = [];

  for (const b of bagInputs) {
    if (b.exhaustedOn) continue;
    if (b.status === "PLANNED") { plannedInputs.push(b); continue; }
    const w = freshnessWindow({ roastLevel: b.roastLevel, process: b.process, producerQuality: b.producerQuality });
    const { day: roastDay, estimated } = estimateRoastDay(b);
    const arrivalDay = b.status === "ORDERED"
      ? (b.expectedArrival ? toDay(b.expectedArrival)
        : toDay(b.orderedOn ?? b.createdAt) + (b.shipDays ?? DEFAULT_SHIP_DAYS))
      : null;
    const weight = b.weightG ?? DEFAULT_BAG_G;
    bags.push({
      id: b.id,
      beanId: b.beanId,
      beanName: b.beanName,
      producerName: b.producerName,
      roastLevel: b.roastLevel,
      status: b.status,
      window: { restEnd: w.restEnd, peakEnd: w.peakEnd, fadeEnd: w.fadeEnd },
      windowBasis: w.basis,
      roastDay,
      roastEstimated: estimated,
      arrivalDay,
      gramsLeft: Math.max(0, weight - b.gramsUsed),
      weightAssumed: b.weightG == null,
      opened: b.openedOn != null || b.gramsUsed > 0,
      phaseToday: phaseAt(today - roastDay, w),
      daysOffRoastToday: today - roastDay,
      finishDay: null,
    });
  }

  // Simulate drinking day by day. Each day: finish opened bags first, then
  // prefer peak > fading > resting > stale; within a phase, the one whose
  // peak ends soonest.
  const remaining = new Map(bags.map((b) => [b.id, b.gramsLeft]));
  const opened = new Set(bags.filter((b) => b.opened).map((b) => b.id));
  const days: Forecast["days"] = [];
  for (let day = today; day < today + HORIZON_DAYS; day++) {
    let need = dailyGrams;
    let firstPick: ForecastBag | null = null;
    while (need > 1e-6) {
      const candidates = bags.filter((b) =>
        (remaining.get(b.id) ?? 0) > 1e-6 && (b.arrivalDay == null || b.arrivalDay <= day));
      if (candidates.length === 0) break;
      candidates.sort((a, b) => {
        const pa = PHASE_RANK[phaseAt(day - a.roastDay, a.window)];
        const pb = PHASE_RANK[phaseAt(day - b.roastDay, b.window)];
        if (pa !== pb) return pa - pb;
        const oa = opened.has(a.id), ob = opened.has(b.id);
        if (oa !== ob) return oa ? -1 : 1;
        return (a.roastDay + a.window.peakEnd) - (b.roastDay + b.window.peakEnd);
      });
      const pick = candidates[0];
      firstPick ??= pick;
      opened.add(pick.id);
      const left = remaining.get(pick.id)!;
      const take = Math.min(left, need);
      remaining.set(pick.id, left - take);
      need -= take;
      if (left - take <= 1e-6) pick.finishDay = day;
    }
    days.push({
      day,
      state: firstPick ? phaseAt(day - firstPick.roastDay, firstPick.window) : "empty",
      bagId: firstPick?.id ?? null,
    });
  }

  const peakGapDay = days.find((d) => d.state !== "peak")?.day ?? null;
  const emptyDay = days.find((d) => d.state === "empty")?.day ?? null;

  const planned: PlannedBag[] = plannedInputs
    .sort((a, b) => (a.priority ?? 1e9) - (b.priority ?? 1e9) || a.createdAt.getTime() - b.createdAt.getTime())
    .map((b) => {
      const w = freshnessWindow({ roastLevel: b.roastLevel, process: b.process, producerQuality: b.producerQuality });
      const shipDays = b.shipDays ?? DEFAULT_SHIP_DAYS;
      const roastDay = today + ROAST_LAG_DAYS;
      return {
        id: b.id,
        beanId: b.beanId,
        beanName: b.beanName,
        producerName: b.producerName,
        roastLevel: b.roastLevel,
        window: { restEnd: w.restEnd, peakEnd: w.peakEnd, fadeEnd: w.fadeEnd },
        windowBasis: w.basis,
        shipDays,
        arrivalDay: today + shipDays,
        peakStartDay: Math.max(roastDay + w.restEnd, today + shipDays),
        peakEndDay: roastDay + w.peakEnd,
      };
    });

  // Order-by: the next bag must arrive and be rested by the gap. Use the top
  // of the to-buy queue if there is one, otherwise assume a light roast.
  let orderByDay: number | null = null;
  let orderByBasis: string;
  const next = planned[0];
  const restEnd = next ? next.window.restEnd : freshnessWindow({ roastLevel: "light" }).restEnd;
  const shipDays = next ? next.shipDays : DEFAULT_SHIP_DAYS;
  if (next) orderByBasis = `${next.producerName} ${next.beanName}: ${shipDays}d shipping, ${restEnd}d rest`;
  else orderByBasis = `No bag queued — assuming a light roast: ${shipDays}d shipping, ${restEnd}d rest`;
  if (peakGapDay != null) {
    orderByDay = peakGapDay - Math.max(ROAST_LAG_DAYS + restEnd, shipDays);
  }

  return { today, dailyGrams, rateIsDefault, bags, planned, days, peakGapDay, emptyDay, orderByDay, orderByBasis };
}
