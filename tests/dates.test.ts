import assert from "node:assert/strict";
import { test } from "node:test";
import { dateOnly, daysSince, fromDateTimeInput, momentDateTime, toDateInput, toDateTimeInput, today } from "@/lib/dates";

test("a brew time survives the form in winter and summer", () => {
  for (const iso of ["2026-12-22T11:47:00.000Z", "2026-07-04T03:30:00.000Z"]) {
    assert.equal(fromDateTimeInput(toDateTimeInput(iso)), iso);
  }
});

test("brew times show in Eastern, not UTC", () => {
  assert.equal(toDateTimeInput("2026-12-22T11:47:00Z"), "2026-12-22T06:47");
  assert.match(momentDateTime("2026-12-22T11:47:00Z"), /Dec 22, 2026 · 6:47\sAM/);
});

test("times convert correctly on both sides of a clock change", () => {
  assert.equal(fromDateTimeInput("2026-03-08T01:30"), "2026-03-08T06:30:00.000Z");
  assert.equal(fromDateTimeInput("2026-03-08T03:30"), "2026-03-08T07:30:00.000Z");
});

test("a bag's roast date never slips a day", () => {
  assert.equal(dateOnly("2026-12-20T00:00:00.000Z"), "Dec 20, 2026");
  assert.equal(toDateInput("2026-12-20T00:00:00.000Z"), "2026-12-20");
});

test("today is the Eastern date, even late in the evening", () => {
  assert.equal(today("2026-12-23T02:00:00Z"), "2026-12-22");
});

test("days off roast counts calendar days", () => {
  assert.equal(daysSince("2026-12-20", "2026-12-22T11:47:00Z"), 2);
  assert.equal(daysSince("2026-12-20", "2026-12-23T02:00:00Z"), 2);
});

test("a blank brew time is refused", () => {
  assert.throws(() => fromDateTimeInput(""));
});
