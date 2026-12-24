import type { Bag, BrewFormValues, Setup } from "@/lib/types";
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

/** The form fields a past setup fills in. */
export const setupValues = (s: Setup) => ({
  grindProfileId: s.grindProfileId,
  aidenProfileId: s.aidenProfileId,
  waterProfileId: s.waterProfileId,
  filterProfileId: s.filterProfileId,
  actualCoffeeG: String(s.coffeeG),
});

const num = (s: string) => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Number(s));

/** Form values → API payload. Blank always means null, so clearing a field really clears it. */
export function toBrewPayload(v: BrewFormValues) {
  const loose = !v.beanBagId;
  return {
    beanId: v.beanId,
    beanBagId: v.beanBagId,
    bagBrewIndex: v.beanBagId ? num(v.bagBrewIndex) : null,
    waterProfileId: v.waterProfileId,
    filterProfileId: v.filterProfileId,
    grindProfileId: v.grindProfileId,
    aidenProfileId: v.aidenProfileId,
    actualCoffeeG: num(v.actualCoffeeG),
    // A bag carries its own dates.
    roastedOn: loose ? v.roastedOn || null : null,
    openedOn: loose ? v.openedOn || null : null,
    brewedAt: fromDateTimeInput(v.brewedAt),
    miscVars: v.miscVars,
  };
}
