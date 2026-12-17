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
    <header className="bg-brand text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 md:px-6">
        {/* Text logo for now — swaps to the SVG once it's outlined */}
       <Link href="/" aria-label="The 90 Minutes — home">
  <img src="/90min-02.svg" alt="The 90 Minutes" className="h-10 w-auto" />
</Link>

        <nav className="flex gap-4 font-display text-[13px] font-semibold uppercase tracking-wider md:gap-8">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`hover:opacity-80 ${l.desktopOnly ? "hidden md:inline" : ""}`}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}