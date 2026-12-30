"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Chip, ErrorNote, Field } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { dateOnlyShort, today } from "@/lib/dates";

type BeanChoice = {
  id: string;
  name: string;
  roastLevel: string;
  producerId: string;
  producerName: string;
  lastWeightG: number | null;
  openBags: { id: string; roastedOn: string | null }[];
};

export default function NewBagForm({ beans, initialBeanId }: { beans: BeanChoice[]; initialBeanId: string | null }) {
  const router = useRouter();
  const producers = [...new Map(beans.map((b) => [b.producerId, b.producerName])).entries()];
  const start = beans.find((b) => b.id === initialBeanId);

  const [producerId, setProducerId] = useState(start?.producerId ?? (producers.length === 1 ? producers[0][0] : ""));
  const [beanId, setBeanId] = useState(start?.id ?? "");
  const [roastedOn, setRoastedOn] = useState("");
  const [openedOn, setOpenedOn] = useState("");
  const [weightG, setWeightG] = useState(start?.lastWeightG != null ? String(start.lastWeightG) : "");
  const [finish, setFinish] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const producerBeans = beans.filter((b) => b.producerId === producerId);
  const bean = beans.find((b) => b.id === beanId);

  function pickBean(b: BeanChoice) {
    setBeanId(b.id);
    setFinish([]);
    setWeightG(b.lastWeightG != null ? String(b.lastWeightG) : "");
  }
  function pickProducer(id: string) {
    setProducerId(id);
    const theirs = beans.filter((b) => b.producerId === id);
    if (theirs.length === 1) pickBean(theirs[0]);
    else { setBeanId(""); setFinish([]); }
  }

  async function save(thenBrew: boolean) {
    setSaving(true);
    setError("");
    try {
      const bag = await api.post<{ id: string }>("/api/bean-bags", {
        beanId,
        roastedOn: roastedOn || null,
        openedOn: openedOn || null,
        weightG: weightG ? parseFloat(weightG) : null,
      });
      await Promise.all(finish.map((id) => api.patch(`/api/bean-bags/${id}`, { exhaustedOn: today() })));
      router.push(thenBrew ? `/brew/new?bag=${bag.id}` : "/");
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 mt-5">
      <div className="at-card p-[18px]">
        <p className="at-eyebrow mb-3">1 · Producer</p>
        <div className="flex flex-wrap gap-2">
          {producers.map(([id, name]) => <Chip key={id} on={id === producerId} onClick={() => pickProducer(id)}>{name}</Chip>)}
          <Link href="/producers" className="at-chip !text-ink-3">+ New</Link>
        </div>
      </div>

      {producerId && (
        <div className="at-card p-[18px]">
          <p className="at-eyebrow mb-3">2 · Bean</p>
          <div className="flex flex-wrap gap-2">
            {producerBeans.map((b) => <Chip key={b.id} on={b.id === beanId} onClick={() => pickBean(b)}>{b.name}</Chip>)}
            <Link href="/beans" className="at-chip !text-ink-3">+ New</Link>
          </div>
        </div>
      )}

      {bean && (
        <div className="at-card p-[18px] space-y-4">
          <p className="at-eyebrow">3 · This bag</p>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Roasted">
              <input type="date" value={roastedOn} onChange={(e) => setRoastedOn(e.target.value)} className="at-input" />
            </Field>
            <Field label="Opened">
              <input type="date" value={openedOn} onChange={(e) => setOpenedOn(e.target.value)} className="at-input" />
            </Field>
          </div>
          <div className="flex items-end gap-2.5">
            <div className="flex-1">
              <Field label="Bag size, grams" hint="optional">
                <input type="number" inputMode="decimal" min="0" step="any" value={weightG} onChange={(e) => setWeightG(e.target.value)} placeholder="e.g. 340" className="at-input" />
              </Field>
            </div>
            <Chip on={openedOn === today()} onClick={() => setOpenedOn(openedOn === today() ? "" : today())}>Opened today</Chip>
          </div>
          {bean.openBags.length > 0 && (
            <div className="border-t border-line pt-4">
              <p className="text-[13.5px] text-ink-2 mb-2.5">
                You already have {bean.openBags.length === 1 ? "a bag" : `${bean.openBags.length} bags`} of this on hand. Finished?
              </p>
              <div className="flex flex-wrap gap-2">
                {bean.openBags.map((b) => (
                  <Chip key={b.id} on={finish.includes(b.id)} onClick={() => setFinish(finish.includes(b.id) ? finish.filter((x) => x !== b.id) : [...finish, b.id])}>
                    Mark {b.roastedOn ? `the ${dateOnlyShort(b.roastedOn)} roast` : "the old bag"} done
                  </Chip>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ErrorNote>{error}</ErrorNote>
      <button type="button" onClick={() => save(false)} disabled={!bean || saving} className="at-cta">{saving ? "Saving…" : "Save bag"}</button>
      <button type="button" onClick={() => save(true)} disabled={!bean || saving} className="at-cta-ghost">Save and brew it now</button>
    </div>
  );
}
