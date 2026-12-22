"use client";

import { useState } from "react";
import { dateOnly, momentDate, today } from "@/lib/dates";
import Link from "next/link";

type BagBrew = {
  id: string;
  brewedAt: string;
  bagBrewIndex: number | null;
  overallScore: number | null;
};

type BagStatus = "PLANNED" | "ORDERED" | "IN_HAND";

type Bag = {
  id: string;
  beanId: string;
  status: BagStatus;
  roastedOn: string | null;
  purchasedOn: string | null;
  openedOn: string | null;
  exhaustedOn: string | null;
  weightG: number | null;
  notes: string | null;
  brewCount: number;
  gramsUsed: number;
  brews: BagBrew[];
};

export default function BeanBagManager({ beanId, initialBags }: { beanId: string; initialBags: Bag[] }) {
  const [bags, setBags] = useState<Bag[]>(initialBags);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedBagId, setExpandedBagId] = useState<string | null>(null);
  const [reordering, setReordering] = useState<string | null>(null);

  const [roastedOn, setRoastedOn] = useState("");
  const [purchasedOn, setPurchasedOn] = useState("");
  const [openedOn, setOpenedOn] = useState("");
  const [exhaustedOn, setExhaustedOn] = useState("");
  const [weightG, setWeightG] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setRoastedOn(""); setPurchasedOn(""); setOpenedOn("");
    setExhaustedOn(""); setWeightG(""); setNotes("");
  }

  function openEdit(bag: Bag) {
    setEditingId(bag.id);
    setRoastedOn(bag.roastedOn ? bag.roastedOn.split("T")[0] : "");
    setPurchasedOn(bag.purchasedOn ? bag.purchasedOn.split("T")[0] : "");
    setOpenedOn(bag.openedOn ? bag.openedOn.split("T")[0] : "");
    setExhaustedOn(bag.exhaustedOn ? bag.exhaustedOn.split("T")[0] : "");
    setWeightG(bag.weightG != null ? String(bag.weightG) : "");
    setNotes(bag.notes ?? "");
    setShowForm(false);
  }

  function closeForm() {
    setShowForm(false); setEditingId(null); resetForm();
  }

  async function save() {
    setSaving(true);
    try {
      const payload = {
        roastedOn: roastedOn || null,
        purchasedOn: purchasedOn || null,
        openedOn: openedOn || null,
        exhaustedOn: exhaustedOn || null,
        weightG: weightG ? parseFloat(weightG) : null,
        notes: notes || null,
      };

      if (editingId) {
        const res = await fetch(`/api/bean-bags/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const updated = await res.json();
        setBags((prev) => prev.map((b) => b.id === editingId ? {
          ...updated,
          roastedOn: updated.roastedOn ?? null,
          openedOn: updated.openedOn ?? null,
          purchasedOn: updated.purchasedOn ?? null,
          exhaustedOn: updated.exhaustedOn ?? null,
          brewCount: b.brewCount,
          gramsUsed: b.gramsUsed,
          brews: b.brews,
        } : b));
      } else {
        const res = await fetch("/api/bean-bags", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ beanId, ...payload }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const bag = await res.json();
        setBags((prev) => [{ ...bag, roastedOn: bag.roastedOn ?? null, openedOn: bag.openedOn ?? null, purchasedOn: bag.purchasedOn ?? null, exhaustedOn: bag.exhaustedOn ?? null, brewCount: 0, gramsUsed: 0, brews: [] }, ...prev]);
      }
      closeForm();
    } catch (err) {
      alert(err instanceof Error ? `Save failed: ${err.message}` : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function markExhausted(bag: Bag) {
    const doneOn = today();
    const res = await fetch(`/api/bean-bags/${bag.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ exhaustedOn: doneOn }),
    });
    if (!res.ok) { alert("Failed to update"); return; }
    setBags((prev) => prev.map((b) => b.id === bag.id ? { ...b, exhaustedOn: doneOn } : b));
  }

  async function addToBuyList() {
    const res = await fetch("/api/bean-bags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ beanId, status: "PLANNED" }),
    });
    if (!res.ok) { alert("Failed to add to buy list"); return; }
    const bag = await res.json();
    setBags((prev) => [{ ...bag, roastedOn: null, openedOn: null, purchasedOn: null, exhaustedOn: null, brewCount: 0, gramsUsed: 0, brews: [] }, ...prev]);
  }

  async function deleteBag(id: string) {
    if (!confirm("Delete this bag? This will not delete associated brews, but they will lose their bag link.")) return;
    const res = await fetch(`/api/bean-bags/${id}`, { method: "DELETE" });
    if (!res.ok) { alert("Failed to delete"); return; }
    setBags((prev) => prev.filter((b) => b.id !== id));
  }

  async function moveBrew(bagId: string, brewIndex: number, direction: "up" | "down") {
    const bag = bags.find((b) => b.id === bagId);
    if (!bag) return;
    const brews = [...bag.brews];
    const swapIndex = direction === "up" ? brewIndex - 1 : brewIndex + 1;
    if (swapIndex < 0 || swapIndex >= brews.length) return;

    [brews[brewIndex], brews[swapIndex]] = [brews[swapIndex], brews[brewIndex]];
    const reindexed = brews.map((b, i) => ({ ...b, bagBrewIndex: i + 1 }));

    setBags((prev) => prev.map((b) => b.id === bagId ? { ...b, brews: reindexed } : b));
    setReordering(bagId);
    try {
      const res = await fetch(`/api/bean-bags/${bagId}/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedBrewIds: reindexed.map((b) => b.id) }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch {
      setBags((prev) => prev.map((b) => b.id === bagId ? { ...b, brews: bag.brews } : b));
      alert("Reorder failed — changes reverted");
    } finally {
      setReordering(null);
    }
  }

  const formVisible = showForm || editingId !== null;

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-3">
        <p className="at-eyebrow">
          Bags <span className="text-ink-3 font-normal normal-case">({bags.length})</span>
        </p>
        <div className="flex gap-3">
          <button onClick={addToBuyList} className="text-ink-2 hover:text-ink text-xs font-medium">
            + Buy list
          </button>
          <button
            onClick={() => { setEditingId(null); resetForm(); setShowForm(true); }}
            className="text-accent-bright hover:text-accent-bright text-xs font-medium"
          >
            + Add bag
          </button>
        </div>
      </div>

      {formVisible && (
        <div className="at-card p-4 mb-3 space-y-3">
          <p className="text-ink text-xs font-semibold">{editingId ? "Edit Bag" : "New Bag"}</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="at-field-label">Roasted on</label>
              <input type="date" value={roastedOn} onChange={(e) => setRoastedOn(e.target.value)} className="at-input" />
            </div>
            <div>
              <label className="at-field-label">Purchased</label>
              <input type="date" value={purchasedOn} onChange={(e) => setPurchasedOn(e.target.value)} className="at-input" />
            </div>
            <div>
              <label className="at-field-label">Opened</label>
              <input type="date" value={openedOn} onChange={(e) => setOpenedOn(e.target.value)} className="at-input" />
            </div>
            <div>
              <label className="at-field-label">Done</label>
              <input type="date" value={exhaustedOn} onChange={(e) => setExhaustedOn(e.target.value)} className="at-input" />
            </div>
          </div>
          <div>
            <label className="at-field-label">Bag size (g, optional)</label>
            <input type="number" min="0" step="1" value={weightG} onChange={(e) => setWeightG(e.target.value)} placeholder="e.g. 250" className="at-input" />
          </div>
          <div>
            <label className="at-field-label">Notes (storage, anything unique)</label>
            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} className="at-input" />
          </div>
          <div className="flex gap-2">
            <button onClick={closeForm} className="at-btn-sm flex-1">Cancel</button>
            <button onClick={save} disabled={saving}
              className="at-btn-sm primary flex-1">
              {saving ? "Saving…" : editingId ? "Update" : "Save"}
            </button>
          </div>
        </div>
      )}

      {bags.length === 0 && !formVisible ? (
        <div className="text-center py-6 text-ink-3 text-xs">
          No bags recorded — add one to start tracking freshness.
        </div>
      ) : (
        <div className="space-y-2">
          {bags.map((bag) => {
            const isActive = !bag.exhaustedOn;
            const statusLabel = bag.exhaustedOn ? "Done" : bag.status === "PLANNED" ? "To buy" : bag.status === "ORDERED" ? "Ordered" : "Active";
            const gramsRemaining = bag.weightG != null ? bag.weightG - bag.gramsUsed : null;
            const isExpanded = expandedBagId === bag.id;
            return (
              <div key={bag.id} className={`at-card overflow-hidden ${isActive ? "" : "opacity-60"}`}>
                <div className="p-4">
                  <div className="mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${isActive ? "bg-good/15 text-good border border-good/30" : "bg-surface-2 text-ink-3"}`}>
                          {statusLabel}
                        </span>
                        <button
                          onClick={() => setExpandedBagId(isExpanded ? null : bag.id)}
                          className="text-ink-3 hover:text-ink text-xs flex items-center gap-1"
                        >
                          {bag.brewCount} brew{bag.brewCount !== 1 ? "s" : ""}
                          {bag.brewCount > 0 && (
                            <span className="text-ink-3">{isExpanded ? "▲" : "▼"}</span>
                          )}
                        </button>
                        {bag.weightG != null && (
                          <span className="text-ink-3 text-xs">
                            {bag.gramsUsed.toFixed(0)}g used
                            {gramsRemaining != null && isActive && ` · ~${Math.max(0, gramsRemaining).toFixed(0)}g left`}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-5 mt-3">
                      {isActive && bag.status === "IN_HAND" && (
                        <button onClick={() => markExhausted(bag)} className="at-link">
                          Mark done
                        </button>
                      )}
                      <button onClick={() => openEdit(bag)} className="at-link">Edit</button>
                      <button onClick={() => deleteBag(bag.id)} className="at-link !text-ink-3">Delete</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    {bag.roastedOn && (
                      <div><span className="text-ink-3">Roasted</span> <span className="text-ink-2">{dateOnly(bag.roastedOn)}</span></div>
                    )}
                    {bag.purchasedOn && (
                      <div><span className="text-ink-3">Purchased</span> <span className="text-ink-2">{dateOnly(bag.purchasedOn)}</span></div>
                    )}
                    {bag.openedOn && (
                      <div><span className="text-ink-3">Opened</span> <span className="text-ink-2">{dateOnly(bag.openedOn)}</span></div>
                    )}
                    {bag.exhaustedOn && (
                      <div><span className="text-ink-3">Done</span> <span className="text-ink-2">{dateOnly(bag.exhaustedOn)}</span></div>
                    )}
                  </div>
                  {bag.notes && <p className="text-ink-3 text-xs mt-2 italic">{bag.notes}</p>}
                </div>

                {isExpanded && bag.brews.length > 0 && (
                  <div className="border-t border-line">
                    {bag.brews.map((brew, idx) => (
                      <div key={brew.id} className="flex items-center gap-2 px-4 py-2.5 border-b border-line last:border-b-0 hover:bg-surface-2 transition-colors group">
                        <span className="bg-accent-soft text-accent-bright text-[10px] px-1.5 py-0.5 rounded-full border border-accent-line shrink-0 w-7 text-center">
                          #{brew.bagBrewIndex ?? idx + 1}
                        </span>
                        <Link href={`/brew/${brew.id}`} className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-ink text-xs">{momentDate(brew.brewedAt)}</span>
                            {brew.overallScore != null ? (
                              <span className="text-accent-bright text-xs font-medium shrink-0">{brew.overallScore}/10</span>
                            ) : (
                              <span className="text-ink-3 text-xs shrink-0">unrated</span>
                            )}
                          </div>
                        </Link>
                        <div className="flex gap-1 shrink-0">
                          <button
                            disabled={idx === 0 || reordering === bag.id}
                            onClick={() => moveBrew(bag.id, idx, "up")}
                            className="text-ink-3 hover:text-ink disabled:opacity-20 disabled:cursor-not-allowed text-xs px-1 py-0.5 rounded"
                            title="Move earlier"
                          >↑</button>
                          <button
                            disabled={idx === bag.brews.length - 1 || reordering === bag.id}
                            onClick={() => moveBrew(bag.id, idx, "down")}
                            className="text-ink-3 hover:text-ink disabled:opacity-20 disabled:cursor-not-allowed text-xs px-1 py-0.5 rounded"
                            title="Move later"
                          >↓</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
