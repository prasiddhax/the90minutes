"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setError("Wrong email or password.");
    else router.replace("/admin");
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl bg-surface p-8">
        <div className="flex items-baseline gap-1.5">
          <span className="font-display text-4xl font-bold text-brand">90&apos;</span>
          <span className="label-caps">Minutes · Admin</span>
        </div>
        <h1 className="font-display text-2xl font-semibold uppercase">Sign in</h1>
        <label className="block space-y-1.5">
          <span className="label-caps text-ink-soft">Email</span>
          <input className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block space-y-1.5">
          <span className="label-caps text-ink-soft">Password</span>
          <input className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="text-sm text-brand-dark">{error}</p>}
        <button disabled={busy} className="w-full rounded-md bg-brand py-3 label-caps text-white disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
        <p className="text-xs text-ink-soft">Accounts are created in Supabase → Authentication → Users.</p>
      </form>
    </div>
  );
}
