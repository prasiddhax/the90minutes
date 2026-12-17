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

export function Chips({ items }: { items: { href: string; label: string; active: boolean }[] }) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
      {items.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          className={`shrink-0 rounded-full px-3.5 py-1.5 label-caps ${c.active ? "bg-ink text-white" : "border border-line bg-surface text-ink"}`}
        >
          {c.label}
        </Link>
      ))}
    </div>
  );
}

export function AdSlot({ height = 250 }: { height?: number }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line bg-brand-subtle label-caps text-brand-dark" style={{ height }}>
      Sponsor / ad space
    </div>
  );
}
