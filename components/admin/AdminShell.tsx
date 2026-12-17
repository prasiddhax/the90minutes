"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

const NAV = [
  ["Dashboard", "/admin"],
  ["Matches & live", "/admin/matches"],
  ["News", "/admin/news"],
  ["Clubs", "/admin/clubs"],
  ["Players", "/admin/players"],
  ["Season", "/admin/settings"],
];

// Everything under /admin: checks you're logged in, then shows the sidebar.
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const isLogin = pathname === "/admin/login";

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null && !isLogin) router.replace("/admin/login");
  }, [session, isLogin, router]);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (isLogin) return <>{children}</>;
  if (!session) return <div className="grid min-h-screen place-items-center text-ink-soft">Loading…</div>;

  return (
    <div className="min-h-screen md:flex">
      <aside className={`bg-ink text-white md:sticky md:top-0 md:flex md:h-screen md:w-60 md:flex-col ${menuOpen ? "" : ""}`}>
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/admin" className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-brand">90&apos;</span>
            <span className="label-caps">Admin</span>
          </Link>
          <button className="label-caps md:hidden" onClick={() => setMenuOpen((v) => !v)}>{menuOpen ? "Close" : "Menu"}</button>
        </div>
        <nav className={`flex-col gap-1 px-3 pb-4 md:flex ${menuOpen ? "flex" : "hidden"}`}>
          {NAV.map(([label, href]) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
            return (
              <Link key={href} href={href} className={`rounded-md px-3 py-2.5 ${active ? "bg-white/10" : "opacity-70 hover:opacity-100"}`}>
                {label}
              </Link>
            );
          })}
          <Link href="/" target="_blank" className="rounded-md px-3 py-2.5 opacity-70 hover:opacity-100">View site ↗</Link>
        </nav>
        <div className={`mt-auto border-t border-white/10 px-5 py-4 text-sm md:block ${menuOpen ? "block" : "hidden"}`}>
          <p className="truncate opacity-70">{session.user.email}</p>
          <button className="mt-1 underline opacity-70 hover:opacity-100" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
