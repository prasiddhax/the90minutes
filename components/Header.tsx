import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import MobileMenu from "@/components/MobileMenu";
import { compHref, getCompetitions } from "@/lib/queries";
import { getFeaturedCompetitions } from "@/lib/hub";

const NEPAL = [
  { href: "/nepal/men", label: "Nepal men" },
  { href: "/nepal/women", label: "Nepal women" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-30 bg-brand text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 md:px-6">
        <Link href="/" aria-label="The Ninety Minutes — home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.svg" alt="The Ninety Minutes" className="h-12 w-auto" />
        </Link>

        {/* Desktop */}
        <nav className="hidden items-center gap-6 label-caps lg:flex">
          <Suspense fallback={null}><FeaturedLinks /></Suspense>
          <NavLink href="/news">News</NavLink>
          <NavLink href="/fixtures">Fixtures</NavLink>
          <NavLink href="/table">Tables</NavLink>
          <Dropdown label="Nepal">
            {NEPAL.map((l) => <DropItem key={l.href} href={l.href}>{l.label}</DropItem>)}
          </Dropdown>
          <Dropdown label="Competitions">
            <Suspense fallback={<span className="block px-4 py-2 opacity-60">Loading…</span>}>
              <CompetitionLinks />
            </Suspense>
            <DropItem href="/competitions">All competitions →</DropItem>
          </Dropdown>
          <NavLink href="/clubs">Clubs</NavLink>
          <NavLink href="/players">Players</NavLink>
          <NavLink href="/stats">Stats</NavLink>
          <SearchIcon />
        </nav>

        {/* Mobile */}
        <div className="flex items-center gap-4 lg:hidden">
          <Suspense fallback={null}><FeaturedLinks mobile /></Suspense>
          <SearchIcon />
          <Suspense fallback={<span className="w-6" />}>
            <MobileMenu
              nepal={NEPAL}
              competitions={
                <Suspense fallback={null}>
                  <CompetitionLinks mobile />
                </Suspense>
              }
            />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function CompetitionLinks({ mobile = false }: { mobile?: boolean }) {
  await connection();
  const comps = (await getCompetitions()).filter((c) => c.type !== "international");
  return (
    <>
      {comps.map((c) =>
        mobile ? (
          <Link key={c.id} href={compHref(c)} className="block py-2 pl-3 text-lg opacity-90">{c.name}</Link>
        ) : (
          <DropItem key={c.id} href={compHref(c)}>{c.name}</DropItem>
        )
      )}
    </>
  );
}

// Competitions switched to "Featured" in Admin get a highlighted button
async function FeaturedLinks({ mobile = false }: { mobile?: boolean }) {
  await connection();
  const list = await getFeaturedCompetitions();
  return (
    <>
      {list.slice(0, mobile ? 1 : 2).map((c) => (
        <Link key={c.id} href={compHref(c)} className="rounded bg-white px-2.5 py-1 font-display font-bold uppercase tracking-wide text-brand transition hover:bg-ink hover:text-white">
          {c.short_name ?? c.name}
        </Link>
      ))}
    </>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="hover:opacity-80">{children}</Link>;
}

function Dropdown({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="group relative">
      <button className="flex items-center gap-1 label-caps hover:opacity-80">
        {label} <span className="text-[10px]">▾</span>
      </button>
      <div className="invisible absolute left-1/2 top-full z-40 w-60 -translate-x-1/2 pt-3 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className="overflow-hidden rounded-lg bg-surface py-2 text-ink shadow-xl ring-1 ring-black/5">{children}</div>
      </div>
    </div>
  );
}

function DropItem({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="block px-4 py-2 normal-case tracking-normal font-body text-[15px] font-medium hover:bg-page">{children}</Link>;
}

function SearchIcon() {
  return (
    <Link href="/search" aria-label="Search" className="hover:opacity-80">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    </Link>
  );
}
