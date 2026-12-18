"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

// ☰ menu for phones
export default function MobileMenu({ nepal, competitions }: { nepal: { href: string; label: string }[]; competitions: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) { setLastPath(pathname); setOpen(false); } // close after navigating

  const main = [["/", "Home"], ["/news", "News"], ["/fixtures", "Fixtures"], ["/table", "Tables"], ["/clubs", "Clubs"], ["/players", "Players"], ["/stats", "Stats"]];

  return (
    <>
      <button aria-label="Menu" onClick={() => setOpen(true)} className="p-1">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-ink px-6 pb-10 pt-4 text-white">
          <div className="flex justify-end">
            <button onClick={() => setOpen(false)} className="label-caps">Close ✕</button>
          </div>
          <nav className="mt-4 space-y-1">
            {main.map(([href, label]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="block py-2 font-display text-3xl font-bold uppercase">{label}</Link>
            ))}
            <p className="pt-6 label-caps text-brand">Nepal</p>
            {nepal.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-2 pl-3 text-lg opacity-90">{l.label}</Link>)}
            <p className="pt-6 label-caps text-brand">Competitions</p>
            <div onClick={() => setOpen(false)}>{competitions}</div>
            <Link href="/competitions" onClick={() => setOpen(false)} className="block py-2 pl-3 text-lg opacity-90">All competitions →</Link>
          </nav>
        </div>
      )}
    </>
  );
}
