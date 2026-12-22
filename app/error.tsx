"use client";

import { useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Empty } from "@/components/ui";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <AppShell>
      <Empty title="This page didn't load">
        <p className="mb-6">Your data is fine. Try again in a moment.</p>
        <button onClick={reset} className="at-btn-sm primary">Try again</button>
      </Empty>
    </AppShell>
  );
}
