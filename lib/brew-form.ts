import type { Bag, BrewFormValues, BrewHistory, GrindProfile, Setup } from "@/lib/types";
import { fromDateTimeInput } from "@/lib/dates";

/** The bag to preselect for a bean: the preferred one if still open, else an open bag on hand. */
export function pickBag(bags: Bag[], beanId: string | null, preferredId: string | null = null): Bag | null {
  const open = bags.filter((b) => b.beanId === beanId && !b.exhaustedOn);
  return (
    open.find((b) => b.id === preferredId) ??
    open.find((b) => b.status === "IN_HAND" && b.openedOn) ??
    open.find((b) => b.status === "IN_HAND") ??
    null
  );
}

/** The setup to load for a bag: its own last brew, else the last brew of the same bean. */
export function setupFor(history: BrewHistory, bagId: string | null, beanId: string | null): Setup | null {
  return (bagId && history.byBag[bagId]) || (beanId && history.byBean[beanId]) || null;
}

export const isOpen = (b: Bag) => b.status === "IN_HAND" && !b.exhaustedOn;

const num = (s: string) => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Number(s));

/** Form values → API payload. Blank always means null, so clearing a field really clears it. */
export function toBrewPayload(v: BrewFormValues, grinds: Pick<GrindProfile, "id" | "setting">[]) {
  const loose = !v.beanBagId;
  const setting = num(v.grindSetting);
  const same = (g: { setting: number }) => setting != null && Math.abs(g.setting - setting) < 0.005;
  // Keep the saved grind it started from if the number still matches; else any saved grind with that number.
  const grind = grinds.find((g) => g.id === v.grindProfileId && same(g)) ?? grinds.find(same);
  return {
    beanId: v.beanId,
    beanBagId: v.beanBagId,
    bagBrewIndex: v.beanBagId ? num(v.bagBrewIndex) : null,
    waterProfileId: v.waterProfileId,
    filterProfileId: v.filterProfileId,
    grindProfileId: grind?.id,
    grindSetting: setting ?? undefined,
    aidenProfileId: v.aidenProfileId,
    actualCoffeeG: num(v.actualCoffeeG),
    // A bag carries its own dates.
    roastedOn: loose ? v.roastedOn || null : null,
    openedOn: loose ? v.openedOn || null : null,
    brewedAt: fromDateTimeInput(v.brewedAt),
    miscVars: v.miscVars,
  };
}
