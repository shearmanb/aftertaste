"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import AidenForm from "@/components/gear/AidenForm";
import AidenRecipe from "@/components/gear/AidenRecipe";
import GearForm from "@/components/gear/GearForm";
import OdeDial from "@/components/OdeDial";
import { Chip, ErrorNote, Field } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { pickBag, setupValues, toBrewPayload } from "@/lib/brew-form";
import { dateOnlyShort } from "@/lib/dates";
import { formatScore } from "@/lib/format";
import { sameSetup } from "@/lib/suggest";
import type { AidenProfile, Bag, BrewFormOptions, BrewFormValues, FilterProfile, GrindProfile, Setup, WaterProfile } from "@/lib/types";
import AddBagForm from "./AddBagForm";
import AddBeanForm from "./AddBeanForm";

type Section = "bean" | "bag" | "grind" | "aiden" | "water" | "filter";

const bagTitle = (b: Bag) =>
  b.roastedOn ? `Roasted ${dateOnlyShort(b.roastedOn)}` : b.openedOn ? `Opened ${dateOnlyShort(b.openedOn)}` : "Bag with no dates";

/** One form for logging and editing. `brewId` present means edit. */
export default function BrewForm({ initial, options, brewId }: {
  initial: BrewFormValues;
  options: BrewFormOptions;
  brewId?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [lists, setLists] = useState(options);
  // Open the first thing that still needs choosing; with a brew to copy, nothing does.
  const [open, setOpen] = useState<Section | null>(
    !initial.beanId ? "bean" : !initial.grindProfileId ? "grind" : !initial.aidenProfileId ? "aiden" : null,
  );
  const [adding, setAdding] = useState(false);
  const [allBeans, setAllBeans] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (patch: Partial<BrewFormValues>) => setV((prev) => ({ ...prev, ...patch }));
  const add = <K extends Exclude<keyof BrewFormOptions, "histories">>(key: K, item: BrewFormOptions[K][number]) =>
    setLists((prev) => ({ ...prev, [key]: [item, ...prev[key]] }));
  const show = (s: Section | null) => { setOpen(s); setAdding(false); };

  const bean = lists.beans.find((b) => b.id === v.beanId);
  const bag = lists.bags.find((b) => b.id === v.beanBagId);
  const grind = lists.grinds.find((g) => g.id === v.grindProfileId);
  const aiden = lists.aidens.find((a) => a.id === v.aidenProfileId);
  const water = lists.waters.find((w) => w.id === v.waterProfileId);
  const filter = lists.filters.find((f) => f.id === v.filterProfileId);
  const beanBags = lists.bags.filter((b) => b.beanId === v.beanId);

  function selectBag(b: Bag | null) {
    // Going back to the bag this brew already had keeps its number.
    const index = b && b.id === initial.beanBagId && brewId ? initial.bagBrewIndex : b ? String(b.nextIndex) : "";
    set({ beanBagId: b?.id ?? null, bagBrewIndex: index });
  }
  function selectBean(id: string) {
    if (id !== v.beanId) {
      selectBag(pickBag(lists.bags, id));
      const h = lists.histories[id];
      // An edit is fixing a record, so it shouldn't swap in another setup.
      set({ beanId: id, roastedOn: "", openedOn: "", ...(!brewId && h && setupValues(h.best ?? h.last)) });
    }
    show(null);
  }
  function selectAiden(a: AidenProfile) {
    if (a.id !== v.aidenProfileId) set({ aidenProfileId: a.id, actualCoffeeG: String(a.coffeeG) });
    show(null);
  }

  // Beans with an open bag are nearly always the ones being brewed.
  const openBeanIds = new Set(lists.bags.filter((b) => !b.exhaustedOn).map((b) => b.beanId));
  const likely = lists.beans.filter((b) => openBeanIds.has(b.id) || b.id === v.beanId);
  const shownBeans = allBeans || likely.length === 0 ? lists.beans : likely;

  const history = v.beanId ? lists.histories[v.beanId] : undefined;
  const setups: { name: string; setup: Setup }[] = [];
  if (history?.best) setups.push({ name: `Best · ${formatScore(history.best.score!)}`, setup: history.best });
  if (history && !(history.best && sameSetup(history.best, history.last))) {
    setups.push({ name: history.last.score != null ? `Last · ${formatScore(history.last.score)}` : "Last", setup: history.last });
  }
  const inUse = (s: Setup) =>
    Object.entries(setupValues(s)).every(([k, val]) => v[k as keyof BrewFormValues] === val);

  async function save() {
    setSaving(true);
    setError("");
    try {
      const body = toBrewPayload(v);
      if (brewId) {
        await api.patch(`/api/brews/${brewId}`, body);
        router.push(`/brew/${brewId}`);
      } else {
        const { id } = await api.post<{ id: string }>("/api/brews", body);
        router.push(`/brew/${id}/taste`);
      }
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  const section = (s: Section, label: string, value: ReactNode, sub: ReactNode, body: ReactNode, addForm: ReactNode) => (
    <div className="border-t border-line first:border-t-0">
      <button type="button" onClick={() => show(open === s ? null : s)} aria-expanded={open === s} className="w-full flex items-center gap-3 px-[18px] py-[13px] text-left">
        <span className="font-mono-plex text-[11px] text-ink-3 w-12 shrink-0">{label}</span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[14.5px] font-semibold truncate ${value ? "" : "text-ink-3"}`}>{value || "Choose"}</span>
          {sub && <span className="block font-mono-plex text-[11px] text-ink-3 mt-0.5 truncate">{sub}</span>}
        </span>
        <span className="at-link shrink-0">{open === s ? "Done" : "Change"}</span>
      </button>
      {open === s && (
        <div className="px-[18px] pb-4 space-y-2">
          {adding ? addForm : (
            <>
              {body}
              <button type="button" onClick={() => setAdding(true)} className="at-link pt-2">+ Add new</button>
            </>
          )}
        </div>
      )}
    </div>
  );

  const option = (key: string, on: boolean, onClick: () => void, title: string, sub?: string | null) => (
    <button key={key} type="button" aria-pressed={on} onClick={onClick}
      className={`w-full text-left rounded-[14px] px-4 py-3 border ${on ? "border-accent-line bg-accent-soft" : "border-line"}`}>
      <span className="block text-[14px] font-semibold">{title}</span>
      {sub && <span className="block font-mono-plex text-[11px] text-ink-3 mt-0.5">{sub}</span>}
    </button>
  );
  const stopAdding = () => setAdding(false);

  return (
    <div className="space-y-4 mt-5">
      {!brewId && bean && (
        <div className="space-y-2.5">
          {setups.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] text-ink-3 mr-1">Setup for this bean</span>
              {setups.map(({ name, setup }) => <Chip key={name} on={inUse(setup)} onClick={() => set(setupValues(setup))}>{name}</Chip>)}
            </div>
          ) : (
            <p className="text-[12.5px] text-ink-3">First brew of this bean, so this is the setup from your last one.</p>
          )}
          {history?.change && (
            <p className="rounded-[14px] border border-accent-line bg-accent-soft px-4 py-3 text-[13.5px]">
              <span className="font-semibold text-accent-bright">Change next time: </span>{history.change.text}
              <span className="block font-mono-plex text-[11px] text-ink-3 mt-1">written about grind {history.change.grind}</span>
            </p>
          )}
        </div>
      )}

      <div className="at-card overflow-hidden">
        {section("bean", "Bean", bean && `${bean.producer.name} — ${bean.name}`,
          bean && [bean.roastLevel, bean.process, bean.region].filter(Boolean).join(" · "),
          <>
            {shownBeans.map((b) => option(b.id, b.id === v.beanId, () => selectBean(b.id), `${b.producer.name} — ${b.name}`, [b.roastLevel, b.process].filter(Boolean).join(" · ")))}
            {shownBeans.length < lists.beans.length && (
              <button type="button" onClick={() => setAllBeans(true)} className="at-link pt-2 mr-5">Show all {lists.beans.length} beans</button>
            )}
          </>,
          <AddBeanForm producers={lists.producers} roastLevels={lists.roastLevels} processes={lists.processes} onCancel={stopAdding}
            onSaved={(b) => { add("beans", b); selectBean(b.id); }} />)}

        {bean && section("bag", "Bag", bag ? bagTitle(bag) : "No bag",
          bag && [v.bagBrewIndex && `brew #${v.bagBrewIndex}`, bag.openedOn && `opened ${dateOnlyShort(bag.openedOn)}`].filter(Boolean).join(" · "),
          <>
            {beanBags.map((b) => option(b.id, b.id === v.beanBagId, () => selectBag(b), bagTitle(b),
              [b.exhaustedOn ? "finished" : b.status === "ORDERED" ? "ordered" : "open", b.weightG && `${b.weightG}g`].filter(Boolean).join(" · ")))}
            {option("none", !v.beanBagId, () => selectBag(null), "No bag")}
            {bag ? (
              <Field label="Brew number from this bag">
                <input type="number" inputMode="numeric" min="1" step="1" value={v.bagBrewIndex} onChange={(e) => set({ bagBrewIndex: e.target.value })} className="at-input" />
              </Field>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Field label="Roasted"><input type="date" value={v.roastedOn} onChange={(e) => set({ roastedOn: e.target.value })} className="at-input" /></Field>
                <Field label="Opened"><input type="date" value={v.openedOn} onChange={(e) => set({ openedOn: e.target.value })} className="at-input" /></Field>
              </div>
            )}
          </>,
          <AddBagForm beanId={bean.id} onCancel={stopAdding} onSaved={(b) => { add("bags", b); selectBag(b); show(null); }} />)}

        {section("grind", "Grind", grind && `${grind.setting} · ${grind.name}`, null,
          <>
            {lists.grinds.map((g) => option(g.id, g.id === v.grindProfileId, () => { set({ grindProfileId: g.id }); show(null); }, `${g.setting} · ${g.name}`))}
          </>,
          <GearForm<GrindProfile> kind="grind" onCancel={stopAdding} onSaved={(g) => { add("grinds", g); set({ grindProfileId: g.id }); show(null); }} />)}

        {section("aiden", "Aiden", aiden?.name, aiden && `${aiden.coffeeG}g / ${aiden.waterG}g · ${aiden.tempF}°F`,
          <>
            {lists.aidens.map((a) => option(a.id, a.id === v.aidenProfileId, () => selectAiden(a), a.name, `${a.coffeeG}g / ${a.waterG}g · ${a.tempF}°F`))}
          </>,
          <AidenForm onCancel={stopAdding} onSaved={(a) => { add("aidens", a); selectAiden(a); }} />)}

        {section("water", "Water", water?.brand ?? "None", water?.additives,
          <>
            {lists.waters.map((w) => option(w.id, w.id === v.waterProfileId, () => { set({ waterProfileId: w.id }); show(null); }, w.brand, w.additives))}
            {option("none", !v.waterProfileId, () => { set({ waterProfileId: null }); show(null); }, "None")}
          </>,
          <GearForm<WaterProfile> kind="water" onCancel={stopAdding} onSaved={(w) => { add("waters", w); set({ waterProfileId: w.id }); show(null); }} />)}

        {section("filter", "Filter", filter?.name ?? "None", null,
          <>
            {lists.filters.map((f) => option(f.id, f.id === v.filterProfileId, () => { set({ filterProfileId: f.id }); show(null); }, f.name))}
            {option("none", !v.filterProfileId, () => { set({ filterProfileId: null }); show(null); }, "None")}
          </>,
          <GearForm<FilterProfile> kind="filter" onCancel={stopAdding} onSaved={(f) => { add("filters", f); set({ filterProfileId: f.id }); show(null); }} />)}
      </div>

      <div className="grid grid-cols-[1fr_2fr] gap-2.5">
        <Field label="Coffee, g">
          <input type="number" inputMode="decimal" min="0" step="any" value={v.actualCoffeeG} placeholder={aiden ? String(aiden.coffeeG) : ""} onChange={(e) => set({ actualCoffeeG: e.target.value })} className="at-input" />
        </Field>
        <Field label="Brewed at">
          <input type="datetime-local" value={v.brewedAt} onChange={(e) => set({ brewedAt: e.target.value })} className="at-input" />
        </Field>
      </div>

      <div className="flex flex-wrap gap-2">
        {[...new Set(["used lid", ...lists.miscVars, ...v.miscVars])].map((m) => (
          <Chip key={m} on={v.miscVars.includes(m)} onClick={() => set({ miscVars: v.miscVars.includes(m) ? v.miscVars.filter((x) => x !== m) : [...v.miscVars, m] })}>{m}</Chip>
        ))}
      </div>

      <ErrorNote>{error}</ErrorNote>
      <button type="button" onClick={save} disabled={saving || !bean || !grind || !aiden || !v.brewedAt} className="at-cta">
        {saving ? "Saving…" : brewId ? "Save changes" : "Log brew"}
      </button>

      {(grind || aiden) && (
        <details className="at-card px-5 py-4">
          <summary className="at-link cursor-pointer">Dial and recipe</summary>
          {grind && <div className="mt-4"><OdeDial setting={grind.setting} /></div>}
          {aiden && <div className="mt-3"><AidenRecipe p={aiden} /></div>}
        </details>
      )}
    </div>
  );
}
