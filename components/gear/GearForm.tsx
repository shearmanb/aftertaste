"use client";

import { useState } from "react";
import OdeDial from "@/components/OdeDial";
import { ErrorNote, Field, FormButtons } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { GEAR, type GearKind } from "@/lib/gear";

export default function GearForm<T extends { id: string }>({ kind, item, onSaved, onCancel }: {
  kind: GearKind;
  item?: T;
  onSaved: (item: T) => void;
  onCancel: () => void;
}) {
  const { noun, fields } = GEAR[kind];
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, String((item as Record<string, unknown> | undefined)?.[f.key] ?? "")])),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const setting = kind === "grind" ? parseFloat(values.setting) : NaN;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = Object.fromEntries(fields.map((f) => {
      const v = values[f.key].trim();
      return [f.key, f.type === "number" ? parseFloat(v) : v || null];
    }));
    try {
      const url = `/api/profiles/${kind}`;
      onSaved(item ? await api.patch<T>(`${url}/${item.id}`, body) : await api.post<T>(url, body));
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="at-card p-5 space-y-4">
      <p className="at-eyebrow">{item ? "Edit" : "New"} {noun}</p>
      {fields.map((f) => {
        const props = {
          value: values[f.key],
          placeholder: f.placeholder,
          className: "at-input",
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setValues((p) => ({ ...p, [f.key]: e.target.value })),
        };
        return (
          <Field key={f.key} label={f.label} hint={f.required ? undefined : "optional"}>
            {f.type === "multiline"
              ? <textarea {...props} rows={2} />
              : f.type === "number"
                ? <input {...props} type="number" inputMode="decimal" min="1" max="11" step="any" />
                : <input {...props} type="text" />}
          </Field>
        );
      })}
      {!Number.isNaN(setting) && <OdeDial setting={setting} />}
      <ErrorNote>{error}</ErrorNote>
      <FormButtons onCancel={onCancel} saving={saving} disabled={fields.some((f) => f.required && !values[f.key].trim())} />
    </form>
  );
}
