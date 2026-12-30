"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AidenForm from "@/components/gear/AidenForm";
import AidenRecipe from "@/components/gear/AidenRecipe";
import GearForm from "@/components/gear/GearForm";
import OdeDial from "@/components/OdeDial";
import { Chip, ErrorNote, Field } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { isOpen, pickBag, setupFor, toBrewPayload } from "@/lib/brew-form";
import { dateOnlyShort, toDateTimeInput } from "@/lib/dates";
import { formatScore, formatStrength } from "@/lib/format";
import { grindLadder, stepGrind, validGrind } from "@/lib/grind";
import type { AidenProfile, Bag, BrewFormOptions, BrewFormValues, FilterProfile, WaterProfile } from "@/lib/types";
import AddBagForm from "./AddBagForm";
import AddBeanForm from "./AddBeanForm";

type Section = "bean" | "bag" | "water" | "filter";

const bagTitle = (b: Bag) =>
  b.roastedOn ? `Roasted ${dateOnlyShort(b.roastedOn)}` : b.openedOn ? `Opened ${dateOnlyShort(b.openedOn)}` : "Bag with no dates";

function Stepper({ label, hint, value, onChange, onStep }: {
  label: string; hint?: ReactNode; value: string; onChange: (v: string) => void; onStep: (direction: 1 | -1) => void;
}) {
  const button = "w-12 h-12 shrink-0 rounded-[14px] border border-line-strong text-2xl text-accent-bright active:bg-accent-soft";
  return (
    <div className="flex items-center gap-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{label}</p>
        {hint && <p className="font-mono-plex text-[11px] text-ink-3 mt-0.5 truncate">{hint}</p>}
      </div>
      <button type="button" aria-label={`Lower ${label}`} onClick={() => onStep(-1)} className={button}>−</button>
      <input aria-label={label} inputMode="decimal" value={value} onFocus={(e) => e.target.select()} onChange={(e) => onChange(e.target.value)}
        className="at-input !w-[82px] !px-1 text-center font-mono-plex !text-[20px] font-semibold" />
      <button type="button" aria-label={`Raise ${label}`} onClick={() => onStep(1)} className={button}>+</button>
    </div>
  );
}

/**
 * One form for logging and editing. `brewId` present means edit.
 * The three things that change brew to brew (grind, coffee, recipe) are up top;
 * everything else is under "More".
 */
export default function BrewForm({ initial, options, brewId }: {
  initial: BrewFormValues;
  options: BrewFormOptions;
  brewId?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [lists, setLists] = useState(options);
  const openBags = lists.bags.filter(isOpen).sort((a, b) => {
    const rank = (id: string) => (lists.history.bagOrder.indexOf(id) + 1) || Infinity;
    return rank(a.id) - rank(b.id);
  });
  // "More" starts open when the basics aren't settled, or when fixing an old brew.
  const [more, setMore] = useState(!!brewId || !openBags.some((b) => b.id === initial.beanBagId));
  const [open, setOpen] = useState<Section | null>(initial.beanId ? null : "bean");
  const [adding, setAdding] = useState(false);
  const [newRecipe, setNewRecipe] = useState(false);
  const [allBeans, setAllBeans] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (patch: Partial<BrewFormValues>) => setV((prev) => ({ ...prev, ...patch }));
  const add = <K extends "beans" | "bags" | "aidens" | "waters" | "filters">(key: K, item: BrewFormOptions[K][number]) =>
    setLists((prev) => ({ ...prev, [key]: [item, ...prev[key]] }));
  const show = (s: Section | null) => { setOpen(s); setAdding(false); };

  const bean = lists.beans.find((b) => b.id === v.beanId);
  const bag = lists.bags.find((b) => b.id === v.beanBagId);
  const aiden = lists.aidens.find((a) => a.id === v.aidenProfileId);
  const water = lists.waters.find((w) => w.id === v.waterProfileId);
  const filter = lists.filters.find((f) => f.id === v.filterProfileId);
  const beanBags = lists.bags.filter((b) => b.beanId === v.beanId);
  const beanName = (id: string) => lists.beans.find((b) => b.id === id);

  const grind = parseFloat(v.grindSetting);
  const grindOk = validGrind(Number.isNaN(grind) ? null : grind);
  const savedGrind = lists.grinds.find((g) => Math.abs(g.setting - grind) < 0.005);
  const coffee = parseFloat(v.actualCoffeeG);
  const lastRated = !brewId && v.beanId ? lists.history.rated[v.beanId] : undefined;

  /** A different bag or bean brings its own last setup. An edit keeps what was recorded. */
  function setupPatch(bagId: string | null, beanId: string): Partial<BrewFormValues> {
    const s = brewId ? null : setupFor(lists.history, bagId, beanId);
    if (!s) return {};
    const dose = s.actualCoffeeG ?? lists.aidens.find((a) => a.id === s.aidenProfileId)?.coffeeG;
    return {
      grindProfileId: s.grindProfileId,
      grindSetting: String(s.grindSetting),
      aidenProfileId: s.aidenProfileId,
      waterProfileId: s.waterProfileId,
      filterProfileId: s.filterProfileId,
      actualCoffeeG: dose != null ? String(dose) : "",
    };
  }
  function selectBag(b: Bag | null, beanId = b?.beanId ?? v.beanId!) {
    const switching = b?.id !== v.beanBagId || beanId !== v.beanId;
    set({
      beanId,
      beanBagId: b?.id ?? null,
      // Going back to the bag this brew already had keeps its number.
      bagBrewIndex: b && b.id === initial.beanBagId && brewId ? initial.bagBrewIndex : b ? String(b.nextIndex) : "",
      ...(beanId !== v.beanId ? { roastedOn: "", openedOn: "" } : {}),
      ...(switching ? setupPatch(b?.id ?? null, beanId) : {}),
    });
  }
  function selectBean(id: string) {
    if (id !== v.beanId) selectBag(pickBag(lists.bags, id), id);
    show(null);
  }
  function selectAiden(a: AidenProfile) {
    if (a.id !== v.aidenProfileId) set({ aidenProfileId: a.id, actualCoffeeG: String(a.coffeeG) });
    setNewRecipe(false);
  }
  const stepCoffee = (by: number) => {
    const base = Number.isNaN(coffee) ? aiden?.coffeeG ?? 18 : coffee;
    set({ actualCoffeeG: String(Math.max(1, Math.round((base + by) * 10) / 10)) });
  };

  // Beans with an open bag are nearly always the ones being brewed.
  const openBeanIds = new Set(lists.bags.filter((b) => !b.exhaustedOn).map((b) => b.beanId));
  const likely = lists.beans.filter((b) => openBeanIds.has(b.id) || b.id === v.beanId);
  const shownBeans = allBeans || likely.length === 0 ? lists.beans : likely;

  async function save() {
    setSaving(true);
    setError("");
    try {
      // An untouched time means "now", even if the form sat open while the kettle ran.
      const now = !brewId && v.brewedAt === initial.brewedAt;
      const body = toBrewPayload(now ? { ...v, brewedAt: toDateTimeInput(new Date()) } : v, lists.grinds);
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
      {openBags.length > 0 && (
        <div>
          <div className="grid grid-cols-2 gap-2">
            {openBags.map((b) => {
              const on = b.id === v.beanBagId;
              const twin = openBags.some((o) => o.id !== b.id && o.beanId === b.beanId);
              return (
                <button key={b.id} type="button" aria-pressed={on} onClick={() => selectBag(b)}
                  className={`text-left rounded-[16px] px-3.5 py-3 border min-w-0 ${openBags.length === 1 ? "col-span-2" : ""} ${on ? "border-accent-line bg-accent-soft" : "border-line bg-surface-2"}`}>
                  <span className="block text-[14.5px] font-bold truncate">{beanName(b.beanId)?.name}</span>
                  <span className="block font-mono-plex text-[11px] text-ink-3 mt-0.5 truncate">
                    {twin && b.roastedOn ? `roasted ${dateOnlyShort(b.roastedOn)}` : beanName(b.beanId)?.producer.name} · #{b.nextIndex}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-5 mt-3">
            <Link href="/bags/new" className="at-link">+ New bag</Link>
            {!more && <button type="button" onClick={() => { setMore(true); show("bean"); }} className="at-link">Other bean or bag</button>}
          </div>
        </div>
      )}

      {lastRated && (
        <Link href={`/brew/${lastRated.brewId}`} className="block rounded-[14px] border border-line px-4 py-3">
          <span className="at-eyebrow">Last rated</span>
          <span className="block font-mono-plex text-[12.5px] text-ink-2 mt-1.5">
            <span className="text-accent-bright font-semibold">{formatScore(lastRated.score)}</span>
            {" · "}grind {lastRated.grindSetting} · {lastRated.recipe}
            {lastRated.strength != null && ` · ${formatStrength(lastRated.strength)}`}
          </span>
          {lastRated.note && <span className="block text-[13px] text-ink-2 mt-1.5">Next time: {lastRated.note}</span>}
        </Link>
      )}

      <div className="at-card p-[18px] space-y-4">
        <Stepper label="Grind" value={v.grindSetting} hint={savedGrind && savedGrind.name !== String(savedGrind.setting) ? savedGrind.name : "Ode Gen 2"}
          onChange={(grindSetting) => set({ grindSetting })}
          onStep={(d) => set({ grindSetting: String(stepGrind(grind, d, grindLadder(lists.grinds.map((g) => g.setting)))) })} />
        <Stepper label="Coffee, g" value={v.actualCoffeeG} onChange={(actualCoffeeG) => set({ actualCoffeeG })} onStep={stepCoffee}
          hint={aiden && coffee > 0 ? `1:${(aiden.waterG / coffee).toFixed(1)} ratio` : undefined} />

        <div className="border-t border-line pt-4">
          <p className="text-[15px] font-bold mb-2.5">Aiden recipe</p>
          {newRecipe ? (
            <AidenForm onCancel={() => setNewRecipe(false)} onSaved={(a) => { add("aidens", a); selectAiden(a); }} />
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {lists.aidens.map((a) => <Chip key={a.id} on={a.id === v.aidenProfileId} onClick={() => selectAiden(a)}>{a.name}</Chip>)}
                <button type="button" onClick={() => setNewRecipe(true)} className="at-chip !text-ink-3">+ New</button>
              </div>
              {aiden && <p className="font-mono-plex text-[11px] text-ink-3 mt-2.5">{aiden.coffeeG}g / {aiden.waterG}g · {aiden.tempF}°F · {aiden.pours.length} {aiden.pours.length === 1 ? "pulse" : "pulses"}</p>}
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[...new Set(["used lid", ...lists.miscVars, ...v.miscVars])].map((m) => (
          <Chip key={m} on={v.miscVars.includes(m)} onClick={() => set({ miscVars: v.miscVars.includes(m) ? v.miscVars.filter((x) => x !== m) : [...v.miscVars, m] })}>{m}</Chip>
        ))}
      </div>

      <ErrorNote>{error}</ErrorNote>
      <button type="button" onClick={save} disabled={saving || !bean || !grindOk || !aiden || !v.brewedAt} className="at-cta">
        {saving ? "Saving…" : brewId ? "Save changes" : "Log brew"}
      </button>

      <div className="at-card overflow-hidden">
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="w-full flex items-center gap-3 px-[18px] py-[13px] text-left">
          <span className="min-w-0 flex-1 font-mono-plex text-[11.5px] text-ink-3 truncate">
            {[water?.brand ?? "No water", filter?.name ?? "No filter", !brewId && v.brewedAt === initial.brewedAt ? "now" : "custom time"].join(" · ")}
          </span>
          <span className="at-link shrink-0">{more ? "Hide" : "More"}</span>
        </button>
        {more && (
          <div className="border-t border-line">
            {section("bean", "Bean", bean && `${bean.producer.name} — ${bean.name}`,
              bean && [bean.roastLevel, bean.process, bean.region].filter(Boolean).join(" · "),
              <>
                {shownBeans.map((b) => option(b.id, b.id === v.beanId, () => selectBean(b.id), `${b.producer.name} — ${b.name}`, [b.roastLevel, b.process].filter(Boolean).join(" · ")))}
                {shownBeans.length < lists.beans.length && (
                  <button type="button" onClick={() => setAllBeans(true)} className="at-link pt-2 mr-5">Show all {lists.beans.length} beans</button>
                )}
              </>,
              <AddBeanForm producers={lists.producers} roastLevels={lists.roastLevels} processes={lists.processes} onCancel={stopAdding}
                onSaved={(b) => { add("beans", b); selectBag(null, b.id); show(null); }} />)}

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

            <div className="border-t border-line px-[18px] py-4">
              <Field label="Brewed at">
                <input type="datetime-local" value={v.brewedAt} onChange={(e) => set({ brewedAt: e.target.value })} className="at-input" />
              </Field>
            </div>
          </div>
        )}
      </div>

      {(grindOk || aiden) && (
        <details className="at-card px-5 py-4">
          <summary className="at-link cursor-pointer">Dial and recipe steps</summary>
          {grindOk && <div className="mt-4"><OdeDial setting={grind} /></div>}
          {aiden && <div className="mt-3"><AidenRecipe p={aiden} /></div>}
        </details>
      )}
    </div>
  );
}
