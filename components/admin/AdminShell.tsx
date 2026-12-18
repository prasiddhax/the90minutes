"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { CAN, NoAccess, RoleContext, type Role } from "@/components/admin/role";

const NAV: [string, string, (r: Role) => boolean][] = [
  ["Dashboard", "/admin", () => true],
  ["Matches & live", "/admin/matches", CAN.matches],
  ["News", "/admin/news", CAN.news],
  ["Countdowns", "/admin/countdowns", CAN.news],
  ["Auction", "/admin/auction", () => true],
  ["Team of the Week", "/admin/totw", CAN.news],
  ["Homepage", "/admin/homepage", CAN.manage],
  ["Teams & clubs", "/admin/clubs", CAN.manage],
  ["Players", "/admin/players", CAN.manage],
  ["Competitions", "/admin/settings", CAN.manage],
  ["Team access", "/admin/team", CAN.team],
];

// Everything under /admin: checks you're logged in, then shows the sidebar.
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const isLogin = pathname === "/admin/login" || pathname === "/admin/welcome";

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null && !isLogin) router.replace("/admin/login");
  }, [session, isLogin, router]);

  useEffect(() => setMenuOpen(false), [pathname]);

  // Look up this person's role
  useEffect(() => {
    if (!session) return;
    supabase.from("profiles").select("role").eq("id", session.user.id).maybeSingle()
      .then(({ data }) => setRole((data?.role as Role) ?? "editor"));
  }, [session]);

  if (isLogin) return <>{children}</>;
  if (!session || !role) return <div className="grid min-h-screen place-items-center text-ink-soft">Loading…</div>;

  // Block pages this role can't use (the database blocks the changes too)
  const section = NAV.filter(([, href]) => href !== "/admin").find(([, href]) => pathname.startsWith(href));
  const allowed = !section || section[2](role);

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
          {NAV.filter(([, , allowed]) => allowed(role)).map(([label, href]) => {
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
          <p className="label-caps text-brand">{role}</p>
          <button className="mt-1 underline opacity-70 hover:opacity-100" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <RoleContext.Provider value={role}>
          <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>{allowed ? children : <NoAccess />}</Suspense>
        </RoleContext.Provider>
      </main>
    </div>
  );
}
