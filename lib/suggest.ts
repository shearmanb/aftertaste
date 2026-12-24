import type { BeanHistory, Setup } from "@/lib/types";

// Works out what to offer first, from what's been logged before. No database access here.

export type PastBrew = {
  beanId: string;
  brewedAt: Date;
  grindProfileId: string;
  grindProfile: { setting: number };
  aidenProfileId: string;
  aidenProfile: { name: string; coffeeG: number };
  waterProfileId: string | null;
  filterProfileId: string | null;
  actualCoffeeG: number | null;
  tastingNote: { overallScore: number; changesToMake: string | null } | null;
};

const toSetup = (b: PastBrew): Setup => ({
  grindProfileId: b.grindProfileId,
  aidenProfileId: b.aidenProfileId,
  waterProfileId: b.waterProfileId,
  filterProfileId: b.filterProfileId,
  coffeeG: b.actualCoffeeG ?? b.aidenProfile.coffeeG,
  score: b.tastingNote?.overallScore ?? null,
  label: `grind ${b.grindProfile.setting} · ${b.aidenProfile.name}`,
});

/** Per bean: the best-rated setup, the latest one, and what the latest rating said to change. */
export function beanHistories(brews: PastBrew[]): Record<string, BeanHistory> {
  const newestFirst = [...brews].sort((a, b) => b.brewedAt.getTime() - a.brewedAt.getTime());
  const out: Record<string, BeanHistory> = {};
  for (const b of newestFirst) {
    const h = (out[b.beanId] ??= { last: toSetup(b), best: null, change: null });
    if (!b.tastingNote) continue;
    // Only the latest rating's note counts; older ones have been acted on or dropped.
    if (!h.best && b.tastingNote.changesToMake) {
      h.change = { text: b.tastingNote.changesToMake, grind: b.grindProfile.setting };
    }
    // Strictly higher, so a tie goes to the more recent brew.
    if (!h.best || b.tastingNote.overallScore > h.best.score!) h.best = toSetup(b);
  }
  return out;
}

export const sameSetup = (a: Setup, b: Setup) =>
  a.grindProfileId === b.grindProfileId && a.aidenProfileId === b.aidenProfileId &&
  a.waterProfileId === b.waterProfileId && a.filterProfileId === b.filterProfileId && a.coffeeG === b.coffeeG;

/** `options` reordered: tags used on this bean, then tags used most overall, then the rest as they were. */
export function rankTags(options: string[], thisBean: string[], everywhere: string[]): string[] {
  const count = (list: string[]) => {
    const m = new Map<string, number>();
    for (const t of list) m.set(t, (m.get(t) ?? 0) + 1);
    return m;
  };
  const here = count(thisBean);
  const all = count(everywhere);
  const n = (m: Map<string, number>, t: string) => m.get(t) ?? 0;
  return [...new Set([...options, ...thisBean])].sort((a, b) => n(here, b) - n(here, a) || n(all, b) - n(all, a));
}

export type Place = { location: string; locationNote: string; method: string };

/** Cafés by latest visit, each with its latest city and the drink ordered there most. `cups` is newest first. */
export function recentPlaces(cups: { location: string; locationNote: string | null; method: string }[], limit = 6): Place[] {
  const groups = new Map<string, typeof cups>();
  for (const c of cups) {
    const key = c.location.trim().toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups.values()].slice(0, limit).map((visits) => ({
    location: visits[0].location,
    locationNote: visits.find((c) => c.locationNote)?.locationNote ?? "",
    method: rankTags([], visits.map((c) => c.method), [])[0],
  }));
}

/** Adds or removes one phrase in a comma-separated note, leaving anything typed alone. */
export function togglePhrase(text: string, phrase: string): string {
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
  return (hasPhrase(text, phrase) ? parts.filter((p) => p.toLowerCase() !== phrase) : [...parts, phrase]).join(", ");
}
export const hasPhrase = (text: string, phrase: string) =>
  text.split(",").some((p) => p.trim().toLowerCase() === phrase);

/** Strength taps, on the stored -10…+10 scale. */
export const STRENGTHS = [
  { value: -7, label: "Weak" },
  { value: -3, label: "A bit weak" },
  { value: 0, label: "Perfect" },
  { value: 3, label: "A bit strong" },
  { value: 7, label: "Strong" },
] as const;

/** Which strength tap an existing value falls under. Early ratings used another scale, so they match none. */
export function strengthTap(v: number | null): number | null {
  if (v == null || !Number.isInteger(v)) return null;
  return v === 0 ? 0 : Math.sign(v) * (Math.abs(v) <= 4 ? 3 : 7);
}
