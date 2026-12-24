import assert from "node:assert/strict";
import { test } from "node:test";
import { beanHistories, hasPhrase, rankTags, recentPlaces, strengthTap, togglePhrase, type PastBrew } from "@/lib/suggest";

const brew = (day: number, grind: number, score: number | null, change: string | null = null, beanId = "a"): PastBrew => ({
  beanId, brewedAt: new Date(Date.UTC(2026, 11, day)), grindProfileId: `g${grind}`, grindProfile: { setting: grind },
  aidenProfileId: "r", aidenProfile: { name: "Recipe", coffeeG: 20 }, waterProfileId: null, filterProfileId: null,
  actualCoffeeG: null, tastingNote: score == null ? null : { overallScore: score, changesToMake: change },
});

test("each bean gets its own best and latest setup", () => {
  const h = beanHistories([brew(1, 4, 9), brew(2, 5, 7), brew(3, 6, null), brew(4, 8, 5, null, "b")]);
  assert.equal(h.a.best?.grindProfileId, "g4");
  assert.equal(h.a.last.grindProfileId, "g6");
  assert.equal(h.b.best?.grindProfileId, "g8");
});

test("a tie goes to the more recent brew, and an unrated bean has no best", () => {
  assert.equal(beanHistories([brew(1, 4, 8), brew(2, 5, 8)]).a.best?.grindProfileId, "g5");
  assert.equal(beanHistories([brew(1, 4, null)]).a.best, null);
});

test("only the latest rating's change note is shown, with the grind it was about", () => {
  assert.deepEqual(beanHistories([brew(1, 4, 9, "old"), brew(2, 5, 7, "finer"), brew(3, 6, null)]).a.change, { text: "finer", grind: 5 });
  assert.equal(beanHistories([brew(1, 4, 6, "old"), brew(2, 5, 7)]).a.change, null);
});

test("flavors: this bean first, then most used, then the usual order", () => {
  assert.deepEqual(rankTags(["apple", "berry", "citrus", "floral"], ["floral"], ["citrus", "citrus", "floral"]), ["floral", "citrus", "apple", "berry"]);
});

test("cafés are grouped, latest first, with the usual drink", () => {
  const cup = (location: string, method: string, locationNote: string | null = null) => ({ location, method, locationNote });
  assert.deepEqual(recentPlaces([cup("Heart", "Latte"), cup("Onyx", "Drip"), cup("heart ", "Espresso", "Portland"), cup("Heart", "Espresso")]), [
    { location: "Heart", locationNote: "Portland", method: "Espresso" },
    { location: "Onyx", locationNote: "", method: "Drip" },
  ]);
});

test("change taps leave typed text alone", () => {
  assert.equal(togglePhrase("try the lid", "finer"), "try the lid, finer");
  assert.equal(togglePhrase("try the lid, finer", "finer"), "try the lid");
  assert.ok(!hasPhrase("much finer", "finer"));
});

test("old strength values land on the nearest tap; the early 0–5 scale lands on none", () => {
  assert.deepEqual([-10, -2, 0, 4, 5, null, 3.5].map(strengthTap), [-7, -3, 0, 3, 7, null, null]);
});
