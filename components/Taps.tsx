"use client";

import { formatScore, formatStrength } from "@/lib/format";
import { STRENGTHS, strengthTap } from "@/lib/suggest";

// Tap-only rating inputs. All start blank, and tapping the chosen answer again clears it.

const tap = (on: boolean) =>
  `min-h-[46px] rounded-[14px] border font-mono-plex font-semibold transition-colors ${
    on ? "border-accent-line bg-accent-soft text-accent-bright" : "border-line text-ink-2 active:bg-accent-soft"}`;

function Head({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between items-baseline mb-2">
      <span className="text-[13.5px] font-semibold text-ink-2">{label}</span>
      <span className={`font-mono-plex text-[12px] ${value ? "text-accent-bright" : "text-ink-3"}`}>{value ?? "not rated"}</span>
    </div>
  );
}

/** 1–10 in one tap, with quarter-point buttons to fine-tune. */
export function ScoreTaps({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const nudge = (by: number) => value != null && onChange(Math.min(10, Math.max(1, value + by)));
  const step = "w-[52px] h-[46px] rounded-[14px] border border-line-strong text-[15px] font-mono-plex text-accent-bright active:bg-accent-soft disabled:opacity-30";
  return (
    <div role="group" aria-label="Overall score">
      <div className="flex items-center justify-between mb-3">
        <button type="button" aria-label="Lower by a quarter" disabled={value == null} onClick={() => nudge(-0.25)} className={step}>−¼</button>
        <p className="font-mono-plex" aria-live="polite">
          <span className={`text-[42px] font-semibold leading-none ${value == null ? "text-ink-3" : "text-accent-bright"}`}>{value == null ? "–" : formatScore(value)}</span>
          <span className="text-ink-3 text-sm"> /10</span>
        </p>
        <button type="button" aria-label="Raise by a quarter" disabled={value == null} onClick={() => nudge(0.25)} className={step}>+¼</button>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" aria-pressed={value != null && Math.floor(value) === n}
            onClick={() => onChange(value === n ? null : n)}
            className={`${tap(value != null && Math.floor(value) === n)} text-[17px]`}>{n}</button>
        ))}
      </div>
    </div>
  );
}

export function StrengthTaps({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const current = strengthTap(value);
  return (
    <div role="group" aria-label="Strength">
      <Head label="Strength" value={value == null ? null : formatStrength(value)} />
      <div className="grid grid-cols-5 gap-1.5">
        {STRENGTHS.map((s) => (
          <button key={s.value} type="button" aria-pressed={current === s.value}
            onClick={() => onChange(current === s.value ? null : s.value)}
            className={`${tap(current === s.value)} text-[11px] leading-tight px-0.5`}>{s.label}</button>
        ))}
      </div>
    </div>
  );
}

/** 0–5. Older ratings can hold quarters; those keep their exact value until tapped. */
export function ScaleTaps({ label, value, onChange, low, high }: {
  label: string; value: number | null; onChange: (v: number | null) => void; low: string; high: string;
}) {
  const current = value == null ? null : Math.round(value);
  return (
    <div role="group" aria-label={label}>
      <Head label={label} value={value == null ? null : `${formatScore(value)}/5`} />
      <div className="grid grid-cols-6 gap-1.5">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-pressed={current === n} onClick={() => onChange(value === n ? null : n)}
            className={`${tap(current === n)} text-[14px]`}>{n}</button>
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-ink-3 mt-1"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}
