"use client";

import { useState } from "react";
import { ErrorNote, Field, FormButtons } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { today } from "@/lib/dates";
import type { Bag } from "@/lib/types";

export default function AddBagForm({ beanId, onSaved, onCancel }: {
  beanId: string;
  onSaved: (bag: Bag) => void;
  onCancel: () => void;
}) {
  const [roastedOn, setRoastedOn] = useState("");
  const [openedOn, setOpenedOn] = useState(() => today());
  const [weightG, setWeightG] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const bag = await api.post<Omit<Bag, "nextIndex">>("/api/bean-bags", {
        beanId, roastedOn: roastedOn || null, openedOn: openedOn || null, weightG: weightG ? parseFloat(weightG) : null,
      });
      onSaved({ ...bag, nextIndex: 1 });
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Roasted"><input type="date" value={roastedOn} onChange={(e) => setRoastedOn(e.target.value)} className="at-input" /></Field>
        <Field label="Opened"><input type="date" value={openedOn} onChange={(e) => setOpenedOn(e.target.value)} className="at-input" /></Field>
      </div>
      <Field label="Bag size, grams" hint="optional">
        <input type="number" inputMode="decimal" min="0" step="any" value={weightG} onChange={(e) => setWeightG(e.target.value)} placeholder="e.g. 250" className="at-input" />
      </Field>
      <ErrorNote>{error}</ErrorNote>
      <FormButtons onCancel={onCancel} saving={saving} />
    </form>
  );
}
