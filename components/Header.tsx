import Link from "next/link";

const links = [
  { href: "/news", label: "News" },
  { href: "/table", label: "Table" },
  { href: "/fixtures", label: "Fixtures" },
  { href: "/clubs", label: "Clubs", desktopOnly: true },
  { href: "/stats", label: "Stats", desktopOnly: true },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-30 bg-brand text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 md:px-6">
        <Link href="/" aria-label="The 90 Minutes — home" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.svg" alt="The 90 Minutes" className="h-12 w-auto" />
        </Link>

        <nav className="flex items-center gap-4 label-caps md:gap-8">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`hover:opacity-80 ${l.desktopOnly ? "hidden md:inline" : ""}`}>
              {l.label}
            </Link>
          ))}
          <Link href="/search" aria-label="Search" className="hover:opacity-80">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>
        </nav>
      </div>
    </header>
  );
}
