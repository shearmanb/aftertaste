"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorNote, Field } from "@/components/ui";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", { password, redirect: false }).catch(() => null);
    if (result?.ok && !result.error) {
      router.push("/");
      return;
    }
    setError(result ? "That password didn't work. After 5 tries, sign-in locks for 15 minutes." : "Couldn't reach the server. Try again.");
    setLoading(false);
  }

  return (
    <main className="min-h-screen grid place-items-center px-[22px]">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4">
        <h1 className="text-[34px] font-extrabold tracking-[-0.03em] mb-6">Aftertaste</h1>
        <Field label="Password">
          <input type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} className="at-input" />
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <button type="submit" disabled={loading || !password} className="at-cta">{loading ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
