"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import OdeDial from "@/components/OdeDial";
import { Empty, IconButton, ICONS } from "@/components/ui";
import { GEAR, type GearKind } from "@/lib/gear";
import GearForm from "./GearForm";
import GearHeader from "./GearHeader";

type Item = {
  id: string; name?: string; brand?: string; additives?: string | null;
  grinder?: string; setting?: number; notes?: string | null;
};

export default function GearScreen({ kind, initial }: { kind: GearKind; initial: Item[] }) {
  const { noun, nameKey } = GEAR[kind];
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null); // item id, or "new"

  const nameOf = (i: Item) => String(i[nameKey as "name" | "brand"] ?? "");

  function onSaved(saved: Item) {
    setItems((prev) => [...prev.filter((i) => i.id !== saved.id), saved].sort((a, b) =>
      kind === "grind" ? a.setting! - b.setting! : nameOf(a).localeCompare(nameOf(b))));
    setEditing(null);
  }

  return (
    <AppShell>
      <GearHeader noun={noun} count={items.length} onAdd={() => setEditing("new")} />
      <div className="space-y-[11px]">
        {editing === "new" && <GearForm<Item> kind={kind} onSaved={onSaved} onCancel={() => setEditing(null)} />}
        {items.map((i) => editing === i.id ? (
          <GearForm<Item> key={i.id} kind={kind} item={i} onSaved={onSaved} onCancel={() => setEditing(null)} />
        ) : (
          <div key={i.id} className="at-card pl-[18px] pr-2 py-3 flex items-center gap-2">
            <div className="min-w-0 flex-1 py-1">
              <p className="text-[15px] font-bold">{nameOf(i)}</p>
              {(i.additives || i.grinder) && <p className="font-mono-plex text-[11.5px] text-ink-3 mt-1">{i.additives ?? i.grinder}</p>}
              {i.notes && <p className="text-[13px] text-ink-2 mt-1.5">{i.notes}</p>}
            </div>
            {i.setting != null && <OdeDial setting={i.setting} />}
            <IconButton label={`Edit ${nameOf(i)}`} d={ICONS.edit} onClick={() => setEditing(i.id)} />
          </div>
        ))}
        {items.length === 0 && !editing && (
          <Empty title={`No ${noun} saved yet`}>
            <button onClick={() => setEditing("new")} className="at-link">Add one →</button>
          </Empty>
        )}
      </div>
    </AppShell>
  );
}
