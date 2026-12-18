import Link from "next/link";

// Small building blocks used on every page

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="pb-2 pt-6">
      {eyebrow && <p className="label-caps text-brand-dark">{eyebrow}</p>}
      <h1 className="font-display text-[40px] font-bold uppercase leading-tight md:text-[56px]">{title}</h1>
      {children}
    </div>
  );
}

export function Section({ title, link, children, className = "" }: {
  title: string;
  link?: { href: string; label: string };
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`pt-6 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 className="font-display text-[28px] font-semibold uppercase">{title}</h2>
        {link && <Link href={link.href} className="label-caps text-brand-dark hover:underline">{link.label}</Link>}
      </div>
      {children}
    </section>
  );
}

export function Skeleton({ count = 1, height = 120 }: { count?: number; height?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-lg bg-line" style={{ height }} />
      ))}
    </div>
  );
}

export function Empty({ title, text, link }: { title?: string; text?: string; link?: { href: string; label: string } }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-center">
      {title && <p className="font-display text-xl font-semibold">{title}</p>}
      {text && <p className="mt-1 text-sm text-ink-soft">{text}</p>}
      {link && <Link href={link.href} className="mt-2 inline-block label-caps text-brand-dark">{link.label}</Link>}
    </div>
  );
}

type TabItem = { href: string; label: string; active: boolean };

// Underlined tabs — the main way to switch views on a page
export function Tabs({ items }: { items: TabItem[] }) {
  return (
    <nav className="-mx-4 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
      <div className="flex gap-6">
        {items.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            scroll={false}
            aria-current={c.active ? "page" : undefined}
            className={`-mb-px shrink-0 border-b-[3px] pb-2.5 pt-1 font-display text-[15px] font-semibold uppercase tracking-wide transition ${c.active ? "border-brand text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
          >
            {c.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

// Small two/three-way switch, e.g. This season | All-time
export function Segmented({ items }: { items: TabItem[] }) {
  return (
    <div className="inline-flex shrink-0 rounded-lg bg-line/60 p-1">
      {items.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          scroll={false}
          className={`rounded-md px-3 py-1.5 font-display text-sm font-semibold uppercase tracking-wide transition ${c.active ? "bg-surface text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}
        >
          {c.label}
        </Link>
      ))}
    </div>
  );
}

// Kept for older imports
export const Chips = Tabs;

export function AdSlot({ height = 250 }: { height?: number }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line bg-brand-subtle label-caps text-brand-dark" style={{ height }}>
      Sponsor / ad space
    </div>
  );
}
