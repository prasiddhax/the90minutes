"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// Invited people land here from their email and choose a password
export default function Welcome() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // The invite link logs them in automatically; wait for that
    supabase.auth.getSession().then(({ data }) => data.session && setReady(true));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => s && setReady(true));
    return () => data.subscription.unsubscribe();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setError(error.message);
    router.replace("/admin");
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ink px-4">
      <form onSubmit={save} className="w-full max-w-sm space-y-4 rounded-xl bg-surface p-8">
        <p className="font-display text-4xl font-bold text-brand">90&apos;</p>
        <h1 className="font-display text-2xl font-semibold uppercase">Welcome to the team</h1>
        {!ready ? (
          <p className="text-ink-soft">Checking your invite link… If nothing happens, open the link from your email again.</p>
        ) : (
          <>
            <label className="block space-y-1.5">
              <span className="label-caps text-ink-soft">Choose a password</span>
              <input className="field" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <p className="text-sm text-brand-dark">{error}</p>}
            <button className="w-full rounded-md bg-brand py-3 label-caps text-white">Save & continue</button>
          </>
        )}
      </form>
    </div>
  );
}
