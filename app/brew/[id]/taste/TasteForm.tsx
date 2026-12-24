"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ScaleTaps, ScoreTaps, StrengthTaps } from "@/components/Taps";
import { Chip, ErrorNote, Field } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { hasPhrase, togglePhrase } from "@/lib/suggest";
import type { Tasting } from "@/lib/schemas";

type Note = Omit<Tasting, "brewIssues" | "miscVars"> & { flavorTags: string[] };

const DIMENSIONS = [
  { key: "fruit", label: "Fruit", low: "None", high: "Tons" },
  { key: "chocolate", label: "Chocolate / roast", low: "None", high: "Rich" },
  { key: "sourness", label: "Sourness / off-flavors", low: "None", high: "Sharp" },
  { key: "clarity", label: "Clarity", low: "Muddy", high: "Clean" },
  { key: "body", label: "Body", low: "Light", high: "Syrupy" },
  { key: "grindAroma", label: "Grind aroma", low: "Muted", high: "Incredible" },
] as const;

const NOTES = [
  { key: "initialThoughts", label: "First thoughts" },
  { key: "bestPart", label: "Best part" },
  { key: "worstPart", label: "Worst part" },
] as const;

const CHANGES = ["finer", "coarser", "hotter", "cooler", "more coffee", "less coffee"];
/** Flavors shown before "Show all". */
const FEW = 8;

export default function TasteForm({ brewId, note, brewIssues, miscVars, bagNotes, options }: {
  brewId: string;
  note: Note | null;
  brewIssues: string[];
  miscVars: string[];
  bagNotes: string[];
  options: { flavorTags: string[]; issues: string[]; miscVars: string[] };
}) {
  const router = useRouter();
  const [score, setScore] = useState<number | null>(note?.overallScore ?? null);
  const [strength, setStrength] = useState<number | null>(note?.strength ?? null);
  const [again, setAgain] = useState<boolean | null>(note?.wouldBrewAgain ?? null);
  const [dims, setDims] = useState(() =>
    Object.fromEntries(DIMENSIONS.map((d) => [d.key, note?.[d.key] ?? null])) as Record<(typeof DIMENSIONS)[number]["key"], number | null>);
  const [texts, setTexts] = useState(() =>
    Object.fromEntries(NOTES.map((n) => [n.key, note?.[n.key] ?? ""])) as Record<(typeof NOTES)[number]["key"], string>);
  const [confirmed, setConfirmed] = useState<string[]>(note?.confirmedTags ?? []);
  const [missed, setMissed] = useState<string[]>(note?.missedTags ?? []);
  // Early ratings only had flavorTags, before they were split by kind.
  const [bonus, setBonus] = useState<string[]>(() =>
    note?.bonusTags.length ? note.bonusTags
      : (note?.flavorTags ?? []).filter((t) => !note?.confirmedTags.includes(t)));
  const [issues, setIssues] = useState(brewIssues);
  const [misc, setMisc] = useState(miscVars);
  const [custom, setCustom] = useState("");
  const [change, setChange] = useState(note?.changesToMake ?? "");
  const [allFlavors, setAllFlavors] = useState(false);
  const [more, setMore] = useState(!!note);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggle = (list: string[], t: string) => (list.includes(t) ? list.filter((x) => x !== t) : [...list, t]);

  // Bag notes cycle: untouched → tasted → missed → untouched.
  function cycle(t: string) {
    if (confirmed.includes(t)) { setConfirmed(toggle(confirmed, t)); setMissed([...missed, t]); }
    else if (missed.includes(t)) setMissed(toggle(missed, t));
    else setConfirmed([...confirmed, t]);
  }
  function addCustom() {
    const t = custom.trim().toLowerCase();
    setCustom("");
    if (!t) return;
    if (bagNotes.includes(t)) {
      setMissed(missed.filter((x) => x !== t));
      if (!confirmed.includes(t)) setConfirmed([...confirmed, t]);
    } else if (!bonus.includes(t)) setBonus([...bonus, t]);
  }

  async function save() {
    if (score == null) return;
    setSaving(true);
    setError("");
    const body: Tasting = {
      overallScore: score, strength, wouldBrewAgain: again, ...dims,
      confirmedTags: confirmed, missedTags: missed, bonusTags: bonus,
      initialThoughts: texts.initialThoughts.trim() || null,
      bestPart: texts.bestPart.trim() || null,
      worstPart: texts.worstPart.trim() || null,
      changesToMake: change.trim() || null,
      brewIssues: issues, miscVars: misc,
    };
    try {
      await api.post(`/api/brews/${brewId}/taste`, body);
      router.push(`/brew/${brewId}`);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  const bonusChoices = [...new Set([...options.flavorTags, ...bonus])].filter((t) => !bagNotes.includes(t));
  const shownFlavors = allFlavors ? bonusChoices : bonusChoices.filter((t, i) => i < FEW || bonus.includes(t));

  return (
    <div className="space-y-4 mt-5">
      <div className="at-card p-5 space-y-6">
        <ScoreTaps value={score} onChange={setScore} />
        <StrengthTaps value={strength} onChange={setStrength} />

        <div className="flex items-center justify-between">
          <span className="text-[13.5px] font-semibold text-ink-2">Brew again?</span>
          <div className="flex gap-2">
            <Chip on={again === true} onClick={() => setAgain(again === true ? null : true)}>Yes</Chip>
            <Chip on={again === false} onClick={() => setAgain(again === false ? null : false)}>No</Chip>
          </div>
        </div>

        <div>
          <p className="text-[13.5px] font-semibold text-ink-2 mb-2">Change next time</p>
          <div className="flex flex-wrap gap-2">
            {CHANGES.map((c) => <Chip key={c} on={hasPhrase(change, c)} onClick={() => setChange(togglePhrase(change, c))}>{c}</Chip>)}
          </div>
          <input value={change} onChange={(e) => setChange(e.target.value)} aria-label="Change next time" placeholder="Or type your own" className="at-input mt-2.5" />
        </div>
      </div>

      <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="at-cta-ghost !py-[13px]">
        {more ? "Hide detail" : "More detail"}
      </button>

      {more && (
        <>
          <div className="at-card p-5 space-y-5">
            {bagNotes.length > 0 && (
              <div>
                <p className="at-eyebrow mb-1">On the bag</p>
                <p className="text-[12px] text-ink-3 mb-3">Tap once if you tasted it, twice if you didn&apos;t.</p>
                <div className="flex flex-wrap gap-2">
                  {bagNotes.map((t) => (
                    <button key={t} type="button" onClick={() => cycle(t)}
                      className={`at-chip ${confirmed.includes(t) ? "active" : missed.includes(t) ? "line-through opacity-60" : ""}`}>
                      {confirmed.includes(t) ? "✓ " : missed.includes(t) ? "✗ " : ""}{t}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="at-eyebrow mb-3">{bagNotes.length ? "Also tasted" : "Tasted"}</p>
              <div className="flex flex-wrap gap-2">
                {shownFlavors.map((t) => <Chip key={t} on={bonus.includes(t)} onClick={() => setBonus(toggle(bonus, t))}>{t}</Chip>)}
              </div>
              {shownFlavors.length < bonusChoices.length && (
                <button type="button" onClick={() => setAllFlavors(true)} className="at-link pt-3">Show all {bonusChoices.length} flavors</button>
              )}
              <div className="flex gap-2 mt-3">
                <input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addCustom(); }}
                  aria-label="Add your own flavor" placeholder="Add your own" className="at-input" />
                <button type="button" onClick={addCustom} className="at-btn-sm">Add</button>
              </div>
            </div>
          </div>

          <div className="at-card p-5 space-y-5">
            <p className="at-eyebrow">Flavor</p>
            {DIMENSIONS.map((d) => (
              <ScaleTaps key={d.key} label={d.label} low={d.low} high={d.high} value={dims[d.key]}
                onChange={(val) => setDims((p) => ({ ...p, [d.key]: val }))} />
            ))}
          </div>

          <div className="at-card p-5 space-y-5">
            <div>
              <p className="at-eyebrow mb-3">Variables</p>
              <div className="flex flex-wrap gap-2">
                {[...new Set(["used lid", ...options.miscVars, ...misc])].map((t) => <Chip key={t} on={misc.includes(t)} onClick={() => setMisc(toggle(misc, t))}>{t}</Chip>)}
              </div>
            </div>
            <div>
              <p className="at-eyebrow mb-3">Problems</p>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...options.issues, ...issues])].map((t) => <Chip key={t} on={issues.includes(t)} onClick={() => setIssues(toggle(issues, t))}>{t}</Chip>)}
              </div>
            </div>
          </div>

          <div className="at-card p-5 space-y-4">
            {NOTES.map((n) => (
              <Field key={n.key} label={n.label}>
                <textarea rows={2} value={texts[n.key]} onChange={(e) => setTexts((p) => ({ ...p, [n.key]: e.target.value }))} className="at-input" />
              </Field>
            ))}
          </div>
        </>
      )}

      <ErrorNote>{error}</ErrorNote>
      <button type="button" onClick={save} disabled={score == null || saving} className="at-cta">
        {saving ? "Saving…" : score == null ? "Set a score to save" : "Save rating"}
      </button>
    </div>
  );
}
