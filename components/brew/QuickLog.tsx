"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { QuickBrew } from "@/lib/types";

/** Home's open bags. "Log it" saves a brew with the shown setup and goes straight to rating. */
export default function QuickLog({ brews }: { brews: QuickBrew[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function log(q: QuickBrew) {
    if (busy) return;
    setBusy(q.beanId);
    setError("");
    try {
      const { id } = await api.post<{ id: string }>("/api/brews", q.body);
      router.push(`/brew/${id}/taste?quick=1`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <div className="space-y-[11px]">
      {brews.map((q) => {
        const form = `/brew/new?bean=${q.beanId}`;
        return (
          <div key={q.beanId} className="at-card flex items-center gap-3 px-[18px] py-[14px]">
            <Link href={form} className="min-w-0 flex-1">
              <p className="text-[15px] font-bold leading-tight truncate">{q.title}</p>
              <p className="font-mono-plex text-[11px] text-ink-3 mt-1.5 truncate">{q.setup}</p>
              {q.change && <p className="text-[12px] text-accent-bright mt-1 line-clamp-2">Next time: {q.change}</p>}
            </Link>
            {q.body ? (
              <button type="button" onClick={() => log(q)} disabled={!!busy} aria-label={`Log ${q.title}`} className="at-btn-sm primary shrink-0">
                {busy === q.beanId ? "Logging…" : "Log it"}
              </button>
            ) : (
              <Link href={form} className="at-btn-sm shrink-0">Set up</Link>
            )}
          </div>
        );
      })}
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}
