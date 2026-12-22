"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { ErrorNote } from "./ui";

export default function DeleteButton({ url, noun, next }: { url: string; noun: string; next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!confirm(`Delete this ${noun}? This can't be undone.`)) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(url);
      router.push(next);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      <button onClick={remove} disabled={busy} className="at-cta-ghost !text-ink-3">{busy ? "Deleting…" : `Delete ${noun}`}</button>
    </>
  );
}
