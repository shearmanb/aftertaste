"use client";

import { useState } from "react";
import AppShell from "@/components/AppShell";
import AidenForm from "@/components/gear/AidenForm";
import AidenRecipe from "@/components/gear/AidenRecipe";
import GearHeader from "@/components/gear/GearHeader";
import { Empty, IconButton, ICONS } from "@/components/ui";
import type { AidenProfile } from "@/lib/types";

export default function AidenScreen({ initial }: { initial: AidenProfile[] }) {
  const [items, setItems] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);

  function onSaved(saved: AidenProfile) {
    setItems((prev) => [...prev.filter((p) => p.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)));
    setEditing(null);
  }

  return (
    <AppShell>
      <GearHeader noun="Aiden recipe" count={items.length} onAdd={() => setEditing("new")} />
      <div className="space-y-[11px]">
        {editing === "new" && <AidenForm onSaved={onSaved} onCancel={() => setEditing(null)} />}
        {items.map((p) => editing === p.id ? (
          <AidenForm key={p.id} item={p} onSaved={onSaved} onCancel={() => setEditing(null)} />
        ) : (
          <div key={p.id} className="at-card p-5">
            <div className="flex items-center justify-between -mt-1.5 -mr-2 mb-1">
              <p className="text-[15px] font-bold">{p.name}</p>
              <IconButton label={`Edit ${p.name}`} d={ICONS.edit} onClick={() => setEditing(p.id)} />
            </div>
            <AidenRecipe p={p} />
            {p.notes && <p className="text-[13px] text-ink-2 mt-3">{p.notes}</p>}
          </div>
        ))}
        {items.length === 0 && !editing && (
          <Empty title="No Aiden recipes yet"><button onClick={() => setEditing("new")} className="at-link">Add one →</button></Empty>
        )}
      </div>
    </AppShell>
  );
}
