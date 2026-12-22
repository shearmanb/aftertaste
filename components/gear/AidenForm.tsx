"use client";

import { useState } from "react";
import { ErrorNote, Field, FormButtons } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { AidenProfile } from "@/lib/types";

const round1 = (n: number) => String(Math.round(n * 10) / 10);
const n = (s: string) => parseFloat(s);

export default function AidenForm({ item, onSaved, onCancel }: {
  item?: AidenProfile;
  onSaved: (p: AidenProfile) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [coffeeG, setCoffeeG] = useState(String(item?.coffeeG ?? 18));
  // Grams are what's saved; the ratio is just another way to set them.
  const [waterG, setWaterG] = useState(String(item?.waterG ?? 270));
  const [ratio, setRatio] = useState(item ? round1(item.waterG / item.coffeeG) : "15");
  const [bloomWaterG, setBloomWaterG] = useState(String(item?.bloomWaterG ?? 36));
  const [bloomTimeS, setBloomTimeS] = useState(String(item?.bloomTimeS ?? 45));
  const [tempF, setTempF] = useState(String(item?.tempF ?? 205));
  const [pulses, setPulses] = useState(() =>
    item?.pours.length
      ? item.pours.map((p) => ({ tempF: String(p.tempF), pauseS: String(p.pauseS ?? 0) }))
      : [{ tempF: "205", pauseS: "30" }, { tempF: "203", pauseS: "30" }, { tempF: "200", pauseS: "30" }],
  );
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function changeCoffee(v: string) {
    setCoffeeG(v);
    if (n(v) > 0 && n(ratio) > 0) setWaterG(String(Math.round(n(v) * n(ratio))));
  }
  function changeRatio(v: string) {
    setRatio(v);
    if (n(v) > 0 && n(coffeeG) > 0) setWaterG(String(Math.round(n(v) * n(coffeeG))));
  }
  function changeWater(v: string) {
    setWaterG(v);
    if (n(v) > 0 && n(coffeeG) > 0) setRatio(round1(n(v) / n(coffeeG)));
  }
  const setPulse = (i: number, patch: Partial<{ tempF: string; pauseS: string }>) =>
    setPulses((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  const numbers = [coffeeG, waterG, bloomWaterG, bloomTimeS, tempF];
  const ready = name.trim() && numbers.every((v) => n(v) >= 0) && n(coffeeG) > 0;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = {
      name: name.trim(),
      coffeeG: n(coffeeG),
      waterG: n(waterG),
      tempF: Math.round(n(tempF)),
      bloomTimeS: Math.round(n(bloomTimeS)),
      bloomWaterG: n(bloomWaterG),
      pours: pulses.map((p, i) => ({
        sequence: i + 1,
        tempF: Math.round(n(p.tempF) || n(tempF)),
        pauseS: Math.round(n(p.pauseS) || 0),
      })),
      notes: notes.trim() || null,
    };
    try {
      onSaved(item
        ? await api.patch<AidenProfile>(`/api/profiles/aiden/${item.id}`, body)
        : await api.post<AidenProfile>("/api/profiles/aiden", body));
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  const number = (label: string, value: string, onChange: (v: string) => void) => (
    <Field label={label}>
      <input type="number" inputMode="decimal" min="0" step="any" value={value} onChange={(e) => onChange(e.target.value)} className="at-input" />
    </Field>
  );

  return (
    <form onSubmit={save} className="at-card p-5 space-y-4">
      <p className="at-eyebrow">{item ? "Edit" : "New"} Aiden recipe</p>
      <Field label="Name">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Light roast 1:16" className="at-input" />
      </Field>
      <div className="grid grid-cols-3 gap-2.5">
        {number("Coffee g", coffeeG, changeCoffee)}
        {number("Ratio 1:", ratio, changeRatio)}
        {number("Water g", waterG, changeWater)}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {number("Bloom g", bloomWaterG, setBloomWaterG)}
        {number("Bloom s", bloomTimeS, setBloomTimeS)}
        {number("Bloom °F", tempF, setTempF)}
      </div>
      <div>
        <span className="at-field-label">Pulses · temp, then pause after</span>
        <div className="space-y-2">
          {pulses.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="font-mono-plex text-xs text-ink-3 w-4">{i + 1}</span>
              <input type="number" inputMode="numeric" aria-label={`Pulse ${i + 1} temperature °F`} placeholder={tempF} value={p.tempF} onChange={(e) => setPulse(i, { tempF: e.target.value })} className="at-input" />
              <span className="text-xs text-ink-3">°F</span>
              <input type="number" inputMode="numeric" aria-label={`Pulse ${i + 1} pause seconds`} placeholder="0" value={p.pauseS} onChange={(e) => setPulse(i, { pauseS: e.target.value })} className="at-input" />
              <span className="text-xs text-ink-3">s</span>
              <button type="button" disabled={pulses.length < 2} onClick={() => setPulses((prev) => prev.filter((_, j) => j !== i))} aria-label={`Remove pulse ${i + 1}`} className="text-ink-3 text-lg px-1 disabled:opacity-30">×</button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setPulses((prev) => [...prev, { ...prev[prev.length - 1] }])} className="at-link mt-3">+ Add pulse</button>
      </div>
      <Field label="Notes" hint="optional">
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="at-input" />
      </Field>
      <ErrorNote>{error}</ErrorNote>
      <FormButtons onCancel={onCancel} saving={saving} disabled={!ready} />
    </form>
  );
}
