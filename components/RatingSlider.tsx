"use client";

/** A slider that stays blank until it's touched, so a default never gets saved as an answer. */
export default function RatingSlider({ label, value, onChange, min = 0, max = 5, step = 0.25, start, low, mid, high, format }: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Where the thumb rests before it's touched. */
  start?: number;
  low?: string;
  mid?: string;
  high?: string;
  format?: (v: number) => string;
}) {
  const resting = start ?? (min + max) / 2;
  return (
    <div>
      <div className="flex justify-between items-baseline">
        <span className="text-[13.5px] font-semibold text-ink-2">{label}</span>
        <span className="font-mono-plex text-[13px]">
          {value == null ? (
            <span className="text-ink-3">not rated</span>
          ) : (
            <>
              <button type="button" onClick={() => onChange(null)} aria-label={`Clear ${label}`} className="text-ink-3 text-[11px] mr-2 px-1">clear</button>
              <span className="text-accent-bright font-semibold">{format ? format(value) : `${+value.toFixed(2)}/${max}`}</span>
            </>
          )}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={value == null ? "not rated" : undefined}
        min={min} max={max} step={step}
        value={value ?? resting}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        // Tapping the resting spot fires no change event, so count the tap itself.
        onClick={(e) => { if (value == null) onChange(parseFloat(e.currentTarget.value)); }}
        className={`at-range ${value == null ? "unset" : ""}`}
      />
      {(low || high) && (
        <div className="flex justify-between text-[11px] text-ink-3">
          <span>{low}</span>{mid && <span>{mid}</span>}<span>{high}</span>
        </div>
      )}
    </div>
  );
}
