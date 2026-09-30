// Hard-coded freshness windows, in days off roast.
//   restEnd — degassing done; bag enters its peak
//   peakEnd — end of peak; flavour starts to flatten
//   fadeEnd — past this the bag is stale
// Lighter roasts are denser and degas slowly, so they need longer rest and
// hold their peak longer. Darker roasts are ready sooner and fade sooner.

export type FreshnessWindow = { restEnd: number; peakEnd: number; fadeEnd: number };

const BY_ROAST: Record<string, FreshnessWindow> = {
  light: { restEnd: 10, peakEnd: 35, fadeEnd: 50 },
  "medium-light": { restEnd: 8, peakEnd: 30, fadeEnd: 45 },
  medium: { restEnd: 6, peakEnd: 25, fadeEnd: 40 },
  "medium-dark": { restEnd: 4, peakEnd: 21, fadeEnd: 32 },
  dark: { restEnd: 3, peakEnd: 16, fadeEnd: 28 },
};

// Producer "quality" is free text; look for words that signal a top-tier or
// a weak roaster. Well-roasted specialty coffee holds its peak longer.
const HIGH_QUALITY = /\b(excellent|exceptional|outstanding|top|great|specialty|competition|amazing|best)\b/i;
const LOW_QUALITY = /\b(poor|bad|inconsistent|stale|meh|mediocre|weak|average)\b/i;

export type FreshnessInput = {
  roastLevel: string;
  process?: string | null;
  producerQuality?: string | null;
};

export function freshnessWindow({ roastLevel, process, producerQuality }: FreshnessInput): FreshnessWindow & { basis: string[] } {
  const key = roastLevel.trim().toLowerCase().replace(/\s+/g, "-");
  const base = BY_ROAST[key] ?? BY_ROAST.medium;
  let { restEnd, peakEnd, fadeEnd } = base;
  const basis = [`${BY_ROAST[key] ? key : "medium (default)"} roast`];

  // Fermented and dried-in-fruit coffees need a little more rest and keep longer.
  const p = process?.toLowerCase() ?? "";
  if (p.includes("anaerobic")) {
    restEnd += 3; peakEnd += 3; fadeEnd += 3;
    basis.push("anaerobic +3d");
  } else if (p.includes("natural") || p.includes("honey")) {
    restEnd += 2; peakEnd += 2; fadeEnd += 2;
    basis.push(`${p.includes("natural") ? "natural" : "honey"} +2d`);
  }

  const q = producerQuality ?? "";
  if (LOW_QUALITY.test(q)) {
    peakEnd -= 5; fadeEnd -= 5;
    basis.push("producer quality −5d");
  } else if (HIGH_QUALITY.test(q)) {
    peakEnd += 7; fadeEnd += 7;
    basis.push("producer quality +7d");
  }

  return { restEnd, peakEnd, fadeEnd, basis };
}

export type FreshnessPhase = "resting" | "peak" | "fading" | "stale";

export function phaseAt(daysOffRoast: number, w: FreshnessWindow): FreshnessPhase {
  if (daysOffRoast < w.restEnd) return "resting";
  if (daysOffRoast <= w.peakEnd) return "peak";
  if (daysOffRoast <= w.fadeEnd) return "fading";
  return "stale";
}
