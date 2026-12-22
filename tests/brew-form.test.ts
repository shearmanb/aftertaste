import assert from "node:assert/strict";
import { test } from "node:test";
import { pickBag, toBrewPayload } from "@/lib/brew-form";
import { BrewCreateSchema, BrewPatchSchema } from "@/lib/schemas";
import type { Bag, BrewFormValues } from "@/lib/types";

const values: BrewFormValues = {
  beanId: "bean", beanBagId: null, bagBrewIndex: "", waterProfileId: "water", filterProfileId: "filter",
  grindProfileId: "grind", aidenProfileId: "aiden", actualCoffeeG: "20.5", roastedOn: "2026-12-01", openedOn: "",
  brewedAt: "2026-12-22T06:47", miscVars: [],
};
const bag = (over: Partial<Bag>): Bag => ({
  id: "a", beanId: "bean", status: "IN_HAND", roastedOn: null, openedOn: null, exhaustedOn: null, weightG: null, nextIndex: 1, ...over,
});

test("removing the filter sends null, so it is really cleared", () => {
  const body = JSON.parse(JSON.stringify(toBrewPayload({ ...values, filterProfileId: null })));
  assert.equal(body.filterProfileId, null);
  assert.equal(BrewPatchSchema.parse(body).filterProfileId, null);
});

test("the form's payload is accepted by the server", () => {
  assert.ok(BrewCreateSchema.safeParse(toBrewPayload(values)).success);
  assert.ok(!BrewCreateSchema.safeParse(toBrewPayload({ ...values, grindProfileId: null })).success);
});

test("a tracked bag's own dates win over loose ones", () => {
  const body = toBrewPayload({ ...values, beanBagId: "a", bagBrewIndex: "3" });
  assert.equal(body.roastedOn, null);
  assert.equal(body.bagBrewIndex, 3);
});

test("blank coffee weight means unknown, not zero", () => {
  assert.equal(toBrewPayload({ ...values, actualCoffeeG: " " }).actualCoffeeG, null);
});

test("a finished bag isn't preselected; an open one is", () => {
  const done = bag({ id: "done", exhaustedOn: "2026-12-10" });
  const fresh = bag({ id: "fresh", openedOn: "2026-12-11" });
  assert.equal(pickBag([done, fresh], "bean", "done")?.id, "fresh");
  assert.equal(pickBag([done, bag({ id: "ordered", status: "ORDERED" })], "bean", "done"), null);
  assert.equal(pickBag([fresh], "other"), null);
});
