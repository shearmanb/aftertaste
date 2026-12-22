export function formatScore(n: number): string {
  return String(+n.toFixed(2));
}

export function scoreColor(score: number): string {
  if (score >= 8) return "var(--accent-bright)";
  if (score >= 7) return "var(--text-1)";
  return "var(--text-2)";
}

/** Strength is stored as a signed position: -10 too weak, 0 perfect, +10 too strong. */
export function formatStrength(s: number | null | undefined): string {
  if (s == null) return "—";
  // Older ratings stored a 0–5 score with decimals instead.
  if (!Number.isInteger(s)) return `${formatScore(s)}/5`;
  if (s === 0) return "perfect";
  return s > 0 ? `+${s} strong` : `${s} weak`;
}
