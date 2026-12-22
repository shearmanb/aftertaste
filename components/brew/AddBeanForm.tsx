"use client";

import { useState } from "react";
import { ErrorNote, Field, FormButtons } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { Bean, Producer } from "@/lib/types";

/** Quick add from the brew form. The Beans screen has the full version. */
export default function AddBeanForm({ producers, roastLevels, processes, onSaved, onCancel }: {
  producers: Producer[];
  roastLevels: string[];
  processes: string[];
  onSaved: (bean: Bean) => void;
  onCancel: () => void;
}) {
  const [producerId, setProducerId] = useState("");
  const [producerName, setProducerName] = useState("");
  const [name, setName] = useState("");
  const [roastLevel, setRoastLevel] = useState(roastLevels[0] ?? "");
  const [region, setRegion] = useState("");
  const [process, setProcess] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      let producer = producerId;
      if (!producer) {
        producer = (await api.post<Producer>("/api/producers", { name: producerName.trim() })).id;
        setProducerId(producer); // a retry shouldn't create the producer twice
      }
      onSaved(await api.post<Bean>("/api/beans", {
        producerId: producer, name: name.trim(), roastLevel, region: region.trim(), process,
      }));
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Producer">
        <select value={producerId} onChange={(e) => setProducerId(e.target.value)} className="at-input">
          <option value="">New producer…</option>
          {producers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      {!producerId && (
        <Field label="Producer name">
          <input value={producerName} onChange={(e) => setProducerName(e.target.value)} className="at-input" />
        </Field>
      )}
      <Field label="Bean or blend">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Yirgacheffe Natural" className="at-input" />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Roast">
          <select value={roastLevel} onChange={(e) => setRoastLevel(e.target.value)} className="at-input">
            {roastLevels.map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
        <Field label="Process">
          <select value={process} onChange={(e) => setProcess(e.target.value)} className="at-input">
            <option value="">—</option>
            {processes.map((p) => <option key={p}>{p}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Region" hint="optional">
        <input value={region} onChange={(e) => setRegion(e.target.value)} className="at-input" />
      </Field>
      <ErrorNote>{error}</ErrorNote>
      <FormButtons onCancel={onCancel} saving={saving} disabled={!name.trim() || !roastLevel || (!producerId && !producerName.trim())} />
    </form>
  );
}
