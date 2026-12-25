"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RatingSlider from "@/components/RatingSlider";
import { Chip, ErrorNote } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { formatScore, formatStrength } from "@/lib/format";

/** Rates the latest unrated brew right on Home. The full form is one tap away. */
export default function QuickRate({ brewId, title, when, others }: {
  brewId: string; title: string; when: string; others: number;
}) {
  const router = useRouter();
  const [score, setScore] = useState<number | null>(null);
  const [strength, setStrength] = useState<number | null>(null);
  const [again, setAgain] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const nudge = (by: number) => setScore((s) => (s == null ? 7 : Math.min(10, Math.max(1, s + by))));

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api.post(`/api/brews/${brewId}/taste`, {
        overallScore: score, strength, wouldBrewAgain: again,
        fruit: null, chocolate: null, sourness: null, clarity: null, body: null, grindAroma: null,
        confirmedTags: [], missedTags: [], bonusTags: [],
        initialThoughts: null, bestPart: null, worstPart: null, changesToMake: null,
      });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  const stepper = "w-11 h-11 shrink-0 rounded-[14px] border border-line-strong text-2xl text-accent-bright active:bg-accent-soft";

  return (
    <div className="at-card mt-4 p-[18px] space-y-4" style={{ borderColor: "var(--accent-line)" }}>
      <div>
        <p className="at-eyebrow">Rate this brew</p>
        <p className="text-[15px] font-bold mt-1.5 truncate">{title}</p>
        <p className="font-mono-plex text-[11px] text-ink-3 mt-0.5">{when}</p>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[13.5px] font-semibold text-ink-2">Score</span>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Lower score" onClick={() => nudge(-0.25)} className={stepper}>−</button>
          <span className={`font-mono-plex text-[26px] font-semibold w-[62px] text-center ${score == null ? "text-ink-3" : "text-accent-bright"}`}>
            {score == null ? "–" : formatScore(score)}
          </span>
          <button type="button" aria-label="Raise score" onClick={() => nudge(0.25)} className={stepper}>+</button>
        </div>
      </div>

      <RatingSlider label="Strength" value={strength} onChange={setStrength} min={-10} max={10} step={1} start={0}
        low="Too weak" mid="Perfect" high="Too strong" format={formatStrength} />

      <div className="flex items-center justify-between">
        <span className="text-[13.5px] font-semibold text-ink-2">Brew again?</span>
        <div className="flex gap-2">
          <Chip on={again === true} onClick={() => setAgain(again === true ? null : true)}>Yes</Chip>
          <Chip on={again === false} onClick={() => setAgain(again === false ? null : false)}>No</Chip>
        </div>
      </div>

      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-2 gap-2.5">
        <Link href={`/brew/${brewId}/taste`} className="at-btn-sm text-center">More detail</Link>
        <button type="button" onClick={save} disabled={score == null || saving} className="at-btn-sm primary">{saving ? "Saving…" : "Save rating"}</button>
      </div>
      {others > 0 && (
        <Link href="/brews" className="at-link block">{others} more unrated →</Link>
      )}
    </div>
  );
}
