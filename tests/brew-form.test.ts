import assert from "node:assert/strict";
import { test } from "node:test";
import { pickBag, setupFor, toBrewPayload } from "@/lib/brew-form";
import { grindLadder, stepGrind } from "@/lib/grind";
import { BrewCreateSchema, BrewPatchSchema } from "@/lib/schemas";
import type { Bag, BrewFormValues, BrewHistory, Setup } from "@/lib/types";

const values: BrewFormValues = {
  beanId: "bean", beanBagId: null, bagBrewIndex: "", waterProfileId: "water", filterProfileId: "filter",
  grindProfileId: "grind", grindSetting: "5.5", aidenProfileId: "aiden", actualCoffeeG: "20.5", roastedOn: "2026-12-01", openedOn: "",
  brewedAt: "2026-12-22T06:47", miscVars: [],
};
const grinds = [{ id: "grind", setting: 5.5 }, { id: "twin", setting: 5.5 }, { id: "fine", setting: 4 }];
const bag = (over: Partial<Bag>): Bag => ({
  id: "a", beanId: "bean", status: "IN_HAND", roastedOn: null, openedOn: null, exhaustedOn: null, weightG: null, nextIndex: 1, ...over,
});

test("removing the filter sends null, so it is really cleared", () => {
  const body = JSON.parse(JSON.stringify(toBrewPayload({ ...values, filterProfileId: null }, grinds)));
  assert.equal(body.filterProfileId, null);
  assert.equal(BrewPatchSchema.parse(body).filterProfileId, null);
});

test("the form's payload is accepted by the server", () => {
  assert.ok(BrewCreateSchema.safeParse(toBrewPayload(values, grinds)).success);
  assert.ok(!BrewCreateSchema.safeParse(toBrewPayload({ ...values, grindSetting: "" }, grinds)).success);
  assert.ok(!BrewCreateSchema.safeParse(toBrewPayload({ ...values, grindSetting: "12" }, grinds)).success);
});

test("a tracked bag's own dates win over loose ones", () => {
  const body = toBrewPayload({ ...values, beanBagId: "a", bagBrewIndex: "3" }, grinds);
  assert.equal(body.roastedOn, null);
  assert.equal(body.bagBrewIndex, 3);
});

test("blank coffee weight means unknown, not zero", () => {
  assert.equal(toBrewPayload({ ...values, actualCoffeeG: " " }, grinds).actualCoffeeG, null);
});

test("a finished bag isn't preselected; an open one is", () => {
  const done = bag({ id: "done", exhaustedOn: "2026-12-10" });
  const fresh = bag({ id: "fresh", openedOn: "2026-12-11" });
  assert.equal(pickBag([done, fresh], "bean", "done")?.id, "fresh");
  assert.equal(pickBag([done, bag({ id: "ordered", status: "ORDERED" })], "bean", "done"), null);
  assert.equal(pickBag([fresh], "other"), null);
});

test("the grind number decides which saved grind a brew uses", () => {
  assert.equal(toBrewPayload(values, grinds).grindProfileId, "grind");
  assert.equal(toBrewPayload({ ...values, grindProfileId: "twin" }, grinds).grindProfileId, "twin");
  assert.equal(toBrewPayload({ ...values, grindSetting: "4" }, grinds).grindProfileId, "fine");
  const fresh = toBrewPayload({ ...values, grindSetting: "6.1" }, grinds);
  assert.equal(fresh.grindProfileId, undefined);
  assert.equal(fresh.grindSetting, 6.1);
});

test("grind steps follow the Ode's clicks", () => {
  const clicks = grindLadder([4, 5.1, 6.2]);
  assert.equal(stepGrind(5, 1, clicks), 5.1);
  assert.equal(stepGrind(5.2, 1, clicks), 6);
  assert.equal(stepGrind(6, -1, clicks), 5.2);
  assert.equal(stepGrind(11, 1, clicks), 11);
  assert.equal(stepGrind(1, -1, clicks), 1);
  assert.deepEqual(grindLadder([]), clicks);
});

test("grind steps follow other ways of writing settings", () => {
  assert.equal(stepGrind(4.5, 1, grindLadder([4.5, 5])), 5);
  assert.equal(stepGrind(4.3, 1, grindLadder([4.3, 4.7])), 4.7);
  assert.equal(stepGrind(4.4, 1, grindLadder([4.4, 5.5])), 4.5);
});

test("a bag loads its own last setup, then its bean's", () => {
  const setup = (grindSetting: number): Setup => ({ grindProfileId: "g", grindSetting, aidenProfileId: "a", waterProfileId: null, filterProfileId: null, actualCoffeeG: 18 });
  const history: BrewHistory = { latest: setup(9), byBag: { a: setup(5) }, byBean: { bean: setup(6) }, rated: {}, bagOrder: ["a"] };
  assert.equal(setupFor(history, "a", "bean")?.grindSetting, 5);
  assert.equal(setupFor(history, "new-bag", "bean")?.grindSetting, 6);
  assert.equal(setupFor(history, null, "unknown"), null);
});
