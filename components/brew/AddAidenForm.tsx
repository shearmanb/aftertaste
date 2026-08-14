"use client";

import { useState } from "react";
import { createAidenProfile } from "@/app/brew/actions";
import type { AidenProfile } from "@/lib/types";

type PulseDraft = { tempF: string; pauseS: string };

export default function AddAidenForm({
  onCreated,
  onCancel,
}: {
  onCreated: (p: AidenProfile) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [coffeeG, setCoffeeG] = useState("");
  const [waterG, setWaterG] = useState("");
  const [tempF, setTempF] = useState("");
  const [bloomTimeS, setBloomTimeS] = useState("");
  const [bloomWaterG, setBloomWaterG] = useState("");
  const [pours, setPours] = useState<PulseDraft[]>([
    { tempF: "", pauseS: "" },
    { tempF: "", pauseS: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const missing: string[] = [];
  if (!name.trim()) missing.push("Profile name");
  if (!coffeeG.trim() || isNaN(parseFloat(coffeeG))) missing.push("Coffee (g)");
  if (!waterG.trim() || isNaN(parseFloat(waterG))) missing.push("Water (g)");
  if (!tempF.trim() || isNaN(parseInt(tempF))) missing.push("Temp (°F)");
  if (!bloomWaterG.trim() || isNaN(parseFloat(bloomWaterG))) missing.push("Bloom water (g)");
  if (!bloomTimeS.trim() || isNaN(parseInt(bloomTimeS))) missing.push("Bloom time (s)");

  function updatePulse(i: number, field: keyof PulseDraft, val: string) {
    setPours((p) => p.map((x, j) => (j === i ? { ...x, [field]: val } : x)));
  }

  async function handleSubmit() {
    if (missing.length > 0) {
      setError(`Fill in: ${missing.join(", ")}`);
      return;
    }
    setError(null);

    const pt = parseInt(tempF);
    // Each pulse keeps its own temp and its own pause — blanks fall back to the
    // brew temp / no pause rather than being shared across pulses.
    const parsedPours = pours.map((p, i) => ({
      sequence: i + 1,
      tempF: p.tempF.trim() === "" ? pt : parseInt(p.tempF),
      pauseS: p.pauseS.trim() === "" ? 0 : parseInt(p.pauseS),
    }));

    setSaving(true);
    try {
      const profile = await createAidenProfile({
        name: name.trim(),
        coffeeG: parseFloat(coffeeG),
        waterG: parseFloat(waterG),
        tempF: pt,
        bloomTimeS: parseInt(bloomTimeS),
        bloomWaterG: parseFloat(bloomWaterG),
        pours: parsedPours,
      });
      onCreated(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create Aiden profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-stone-900 border border-stone-800 rounded-xl p-4 mb-4 space-y-3">
      <p className="text-stone-400 text-xs font-semibold uppercase tracking-wide">New Aiden profile</p>
      <div>
        <label className="text-stone-500 text-xs block mb-1">Profile name *</label>
        <input type="text" placeholder="e.g. Light Roast 1:16" value={name}
          onChange={(e) => setName(e.target.value)} className="input-field" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="text-stone-500 text-xs block mb-1">Coffee (g) *</label>
          <input type="number" inputMode="decimal" min="0" step="0.1" placeholder="20" value={coffeeG}
            onChange={(e) => setCoffeeG(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="text-stone-500 text-xs block mb-1">Water (g) *</label>
          <input type="number" inputMode="decimal" min="0" step="1" placeholder="320" value={waterG}
            onChange={(e) => setWaterG(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="text-stone-500 text-xs block mb-1">Temp (°F) *</label>
          <input type="number" inputMode="numeric" min="150" max="215" step="1" placeholder="205" value={tempF}
            onChange={(e) => setTempF(e.target.value)} className="input-field" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-stone-500 text-xs block mb-1">Bloom water (g) *</label>
          <input type="number" inputMode="decimal" min="0" step="1" placeholder="60" value={bloomWaterG}
            onChange={(e) => setBloomWaterG(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="text-stone-500 text-xs block mb-1">Bloom time (s) *</label>
          <input type="number" inputMode="numeric" min="0" step="1" placeholder="45" value={bloomTimeS}
            onChange={(e) => setBloomTimeS(e.target.value)} className="input-field" />
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-stone-500 text-xs">Pulses — temp &amp; pause set per pulse</label>
          <button type="button"
            onClick={() => setPours((p) => [...p, { tempF: p[p.length - 1]?.tempF ?? "", pauseS: p[p.length - 1]?.pauseS ?? "" }])}
            className="text-amber-500 hover:text-amber-400 text-xs">+ Add pulse</button>
        </div>
        <div className="space-y-2">
          {pours.map((pour, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="flex-1 min-w-0">
                <label className="text-stone-600 text-[11px] block mb-1">Pulse {i + 1} temp (°F)</label>
                <input type="number" inputMode="numeric" min="150" max="215" step="1" placeholder={tempF || "205"}
                  value={pour.tempF} onChange={(e) => updatePulse(i, "tempF", e.target.value)}
                  className="input-field" />
              </div>
              <div className="flex-1 min-w-0">
                <label className="text-stone-600 text-[11px] block mb-1">Pause after (s)</label>
                <input type="number" inputMode="numeric" min="0" step="1" placeholder="0"
                  value={pour.pauseS} onChange={(e) => updatePulse(i, "pauseS", e.target.value)}
                  className="input-field" />
              </div>
              {pours.length > 1 && (
                <button type="button" onClick={() => setPours((p) => p.filter((_, j) => j !== i))}
                  className="text-stone-600 hover:text-red-400 text-lg leading-none shrink-0 px-1 py-2"
                  aria-label={`Remove pulse ${i + 1}`}>×</button>
              )}
            </div>
          ))}
        </div>
        <p className="text-stone-600 text-[11px] mt-2">Blank temp uses the brew temp above; blank pause means no pause.</p>
      </div>
      {error && <p className="text-red-400 text-xs">{error}</p>}
      <div className="flex gap-2">
        <button onClick={onCancel} className="flex-1 py-2.5 bg-stone-800 text-stone-400 rounded-xl text-sm">Cancel</button>
        <button onClick={handleSubmit} disabled={saving}
          className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-semibold rounded-xl transition-colors text-sm">
          {saving ? "Saving…" : "Create & select →"}
        </button>
      </div>
    </div>
  );
}
