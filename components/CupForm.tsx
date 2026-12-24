"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ScoreTaps } from "@/components/Taps";
import { Chip, ErrorNote, Field } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { fromDateTimeInput } from "@/lib/dates";
import type { Place } from "@/lib/suggest";

export type CupValues = {
  location: string;
  locationNote: string;
  method: string;
  beanId: string;
  overallScore: number | null;
  notes: string;
  visitedAt: string;
};

/** Logs a café cup, or edits one when `cupId` is given. */
export default function CupForm({ initial, methods, places, beans, cupId }: {
  initial: CupValues;
  methods: string[];
  places: Place[];
  beans: { id: string; label: string }[];
  cupId?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (patch: Partial<CupValues>) => setV((prev) => ({ ...prev, ...patch }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = {
        location: v.location.trim(),
        locationNote: v.locationNote.trim() || null,
        method: v.method,
        beanId: v.beanId || null,
        overallScore: v.overallScore,
        notes: v.notes.trim() || null,
        visitedAt: fromDateTimeInput(v.visitedAt),
      };
      const { id } = cupId
        ? await api.patch<{ id: string }>(`/api/outside-cups/${cupId}`, body)
        : await api.post<{ id: string }>("/api/outside-cups", body);
      router.push(`/outside-cup/${id}`);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 mt-5">
      <div className="at-card p-5 space-y-4">
        {!cupId && places.length > 0 && (
          <div>
            <span className="at-field-label">Been before</span>
            <div className="flex flex-wrap gap-2">
              {places.map((p) => <Chip key={p.location} on={v.location === p.location} onClick={() => set(p)}>{p.location}</Chip>)}
            </div>
          </div>
        )}
        <Field label="Café or shop">
          <input value={v.location} onChange={(e) => set({ location: e.target.value })} className="at-input" />
        </Field>
        <Field label="City or address" hint="optional">
          <input value={v.locationNote} onChange={(e) => set({ locationNote: e.target.value })} placeholder="e.g. Portland, OR" className="at-input" />
        </Field>
        <Field label="When">
          <input type="datetime-local" value={v.visitedAt} onChange={(e) => set({ visitedAt: e.target.value })} className="at-input" />
        </Field>
      </div>

      <div className="at-card p-5 space-y-4">
        <div>
          <span className="at-field-label">Drink</span>
          <div className="flex flex-wrap gap-2">
            {[...new Set([...methods, ...(v.method ? [v.method] : [])])].map((m) => <Chip key={m} on={v.method === m} onClick={() => set({ method: m })}>{m}</Chip>)}
          </div>
        </div>
        <Field label="Bean" hint="if you know it">
          <select value={v.beanId} onChange={(e) => set({ beanId: e.target.value })} className="at-input">
            <option value="">Not sure</option>
            {beans.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
          </select>
        </Field>
      </div>

      <div className="at-card p-5 space-y-5">
        <ScoreTaps value={v.overallScore} onChange={(overallScore) => set({ overallScore })} />
        <Field label="Notes" hint="optional">
          <textarea rows={3} value={v.notes} onChange={(e) => set({ notes: e.target.value })} className="at-input" />
        </Field>
      </div>

      <ErrorNote>{error}</ErrorNote>
      <button type="submit" disabled={saving || !v.location.trim() || !v.method || !v.visitedAt} className="at-cta">
        {saving ? "Saving…" : cupId ? "Save changes" : "Save cup"}
      </button>
    </form>
  );
}
