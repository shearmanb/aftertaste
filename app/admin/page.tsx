"use client";

import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import { ErrorNote, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";

type Option = { id: string; category: string; value: string };

const CATEGORIES = [
  { key: "process", label: "Process", hint: "e.g. Washed, Natural, Honey" },
  { key: "roastLevel", label: "Roast level", hint: "e.g. light, medium-light, dark" },
  { key: "beanTastingNote", label: "Bag tasting notes", hint: "e.g. blueberry, jasmine, caramel" },
  { key: "flavorTag", label: "Flavor tags", hint: "e.g. berry, citrus, roasty" },
  { key: "brewIssue", label: "Brew problems", hint: "e.g. channeling, stale beans" },
  { key: "miscVar", label: "Variables", hint: "e.g. pre-infusion, bypass water" },
  { key: "outsideCupMethod", label: "Café drinks", hint: "e.g. Cortado, Pour Over" },
];

const byValue = (a: Option, b: Option) => a.value.localeCompare(b.value);

export default function AdminPage() {
  const [options, setOptions] = useState<Option[]>([]);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Option | null>(null);
  const [error, setError] = useState("");
  const [restored, setRestored] = useState("");
  const [restoring, setRestoring] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get<Option[]>("/api/options").then(setOptions).catch((err) => setError(errorMessage(err)));
  }, []);

  async function run(action: () => Promise<void>) {
    setError("");
    try { await action(); } catch (err) { setError(errorMessage(err)); }
  }

  const add = (category: string) => run(async () => {
    const value = inputs[category]?.trim();
    if (!value) return;
    const opt = await api.post<Option>("/api/options", { category, value });
    setOptions((prev) => [...prev, opt].sort(byValue));
    setInputs((p) => ({ ...p, [category]: "" }));
  });

  const rename = () => run(async () => {
    if (!editing?.value.trim()) return;
    const updated = await api.patch<Option>(`/api/options/${editing.id}`, { value: editing.value.trim() });
    setOptions((prev) => prev.map((o) => (o.id === updated.id ? updated : o)).sort(byValue));
    setEditing(null);
  });

  const remove = (id: string) => run(async () => {
    await api.delete(`/api/options/${id}`);
    setOptions((prev) => prev.filter((o) => o.id !== id));
  });

  async function restore(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked || !confirm(`Restore from ${picked.name}? This adds anything missing. Nothing already in the app changes.`)) return;
    setRestored("");
    setRestoring(true);
    await run(async () => {
      const backup = await picked.text().then(JSON.parse).catch(() => { throw new Error("That file isn't a backup."); });
      const { added } = await api.post<{ added: Record<string, number> }>("/api/import", backup);
      const total = Object.values(added).reduce((a, b) => a + b, 0);
      setRestored(total ? `Restored ${total} missing records, including ${added.brew} brews.` : "Everything in that backup is already here.");
      setOptions(await api.get<Option[]>("/api/options"));
    });
    setRestoring(false);
  }

  return (
    <AppShell>
      <PageHeader title="Control panel" sub="Backup and the lists used in forms" />
      <div className="space-y-4 mt-5">
        <div className="at-card p-5">
          <p className="at-eyebrow mb-3">Backup</p>
          <p className="text-[13.5px] text-ink-2 mb-4">Save everything to a file. Restoring adds back anything missing and leaves the rest alone.</p>
          <div className="grid grid-cols-2 gap-2.5">
            <a href="/api/export" download className="at-btn-sm primary text-center">Download</a>
            <button onClick={() => file.current?.click()} disabled={restoring} className="at-btn-sm">{restoring ? "Restoring…" : "Restore"}</button>
          </div>
          <input ref={file} type="file" accept="application/json,.json" onChange={restore} className="hidden" aria-label="Backup file" />
          {restored && <p role="status" className="text-[13.5px] text-good mt-3">{restored}</p>}
        </div>

        <ErrorNote>{error}</ErrorNote>

        {CATEGORIES.map(({ key, label, hint }) => (
          <div key={key} className="at-card p-5">
            <p className="at-eyebrow mb-3">{label}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {key === "miscVar" && <span className="at-chip opacity-60">used lid · built in</span>}
              {options.filter((o) => o.category === key).map((o) => editing?.id === o.id ? (
                <form key={o.id} onSubmit={(e) => { e.preventDefault(); rename(); }} className="flex gap-2 w-full">
                  <input autoFocus aria-label={`Rename ${o.value}`} value={editing.value} onChange={(e) => setEditing({ ...editing, value: e.target.value })} className="at-input" />
                  <button type="submit" className="at-btn-sm primary">Save</button>
                  <button type="button" onClick={() => setEditing(null)} className="at-btn-sm">Cancel</button>
                </form>
              ) : (
                <span key={o.id} className="at-chip !py-0 !pr-1 inline-flex items-center">
                  <button onClick={() => setEditing(o)} aria-label={`Rename ${o.value}`} className="py-[7px]">{o.value}</button>
                  <button onClick={() => remove(o.id)} aria-label={`Remove ${o.value}`} className="px-2 py-[7px] text-ink-3">×</button>
                </span>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); add(key); }} className="flex gap-2">
              <input aria-label={`Add to ${label}`} placeholder={hint} value={inputs[key] ?? ""} onChange={(e) => setInputs((p) => ({ ...p, [key]: e.target.value }))} className="at-input" />
              <button type="submit" disabled={!inputs[key]?.trim()} className="at-btn-sm">Add</button>
            </form>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
