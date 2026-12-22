// Two kinds of dates live in the database, and mixing them up is what used to
// show brews 5 hours off and bags a day early:
//
//   Moments    (brewedAt, visitedAt)            a real instant, shown in APP_TZ
//   Date-only  (roastedOn, openedOn, …)         stored as UTC midnight, shown in UTC
//
// Always format through these helpers rather than calling date-fns directly.

export const APP_TZ = "America/New_York";
const DAY_MS = 86_400_000;

type D = Date | string;

const fmt = (d: D, timeZone: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone, ...opts }).format(new Date(d));

const DAY: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
const FULL: Intl.DateTimeFormatOptions = { ...DAY, year: "numeric" };
const TIME: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };

// Moments
export const momentDay = (d: D) => fmt(d, APP_TZ, DAY);
export const momentDate = (d: D) => fmt(d, APP_TZ, FULL);
export const momentDayTime = (d: D) => `${fmt(d, APP_TZ, DAY)} · ${fmt(d, APP_TZ, TIME)}`;
export const momentDateTime = (d: D) => `${fmt(d, APP_TZ, FULL)} · ${fmt(d, APP_TZ, TIME)}`;

// Date-only values
export const dateOnly = (d: D) => fmt(d, "UTC", FULL);
export const dateOnlyShort = (d: D) => fmt(d, "UTC", DAY);
export const toDateInput = (d: D | null | undefined) =>
  d ? new Date(d).toISOString().slice(0, 10) : "";

function wallClock(d: D) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TZ, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(d));
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** Moment → value for <input type="datetime-local">. */
export const toDateTimeInput = (d: D) => wallClock(d);

/** Value of <input type="datetime-local"> → ISO moment. */
export function fromDateTimeInput(value: string): string {
  const asUtc = new Date(`${value.slice(0, 16)}Z`).getTime();
  if (Number.isNaN(asUtc)) throw new Error("Pick a valid date and time");
  const offsetAt = (ms: number) => new Date(`${wallClock(new Date(ms))}Z`).getTime() - ms;
  // Second pass settles times near a daylight-saving switch.
  const first = asUtc - offsetAt(asUtc);
  return new Date(asUtc - offsetAt(first)).toISOString();
}

/** Today's calendar date in APP_TZ, as yyyy-mm-dd. */
export const today = (now: D = new Date()) => wallClock(now).slice(0, 10);

/** Calendar day number of a moment in APP_TZ; comparable with date-only day numbers. */
export const momentDayNumber = (d: D) =>
  Math.floor(new Date(`${today(d)}T00:00:00Z`).getTime() / DAY_MS);

/** Whole calendar days from a date-only value to a moment. */
export const daysSince = (date: D, moment: D = new Date()) =>
  momentDayNumber(moment) - Math.floor(new Date(date).getTime() / DAY_MS);
