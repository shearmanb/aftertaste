"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorNote } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";

/** Shown after a one-tap log, so a mis-tap is easy to fix. */
export default function QuickNote({ brewId, setup }: { brewId: string; setup: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function undo() {
    setBusy(true);
    setError("");
    try {
      await api.delete(`/api/brews/${brewId}`);
      router.replace("/");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-2">
      <div className="rounded-[14px] border border-accent-line bg-accent-soft px-4 py-3">
        <p className="text-[13px] font-semibold">Logged: {setup}</p>
        <div className="flex gap-5 mt-2">
          <Link href={`/brew/${brewId}/edit`} className="at-link">Change setup</Link>
          <button type="button" onClick={undo} disabled={busy} className="at-link">{busy ? "Undoing…" : "Undo"}</button>
        </div>
      </div>
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}
