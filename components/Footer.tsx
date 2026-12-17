import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-12 bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:flex-row md:justify-between md:px-6">
       <div>
  <img src="/90min-02.svg" alt="The 90 Minutes" className="h-16 w-auto" />
  <p className="mt-3 text-sm opacity-70">Every minutes tells a story.</p>
</div>
        <div className="grid grid-cols-2 gap-8 text-sm md:grid-cols-3">
          <FooterCol title="Explore" items={[["News", "/news"], ["Fixtures", "/fixtures"], ["Table", "/table"], ["Clubs", "/clubs"]]} />
          <FooterCol title="Follow" items={[["Facebook", "#"], ["Instagram", "#"], ["TikTok", "#"], ["YouTube", "#"]]} />
          <FooterCol title="Company" items={[["About", "/about"], ["Advertise", "/advertise"], ["Contact", "/contact"]]} />
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div className="space-y-2">
      <p className="font-display text-[13px] font-semibold uppercase tracking-wider">{title}</p>
      {items.map(([label, href]) => (
        <Link key={label} href={href} className="block opacity-70 hover:opacity-100">{label}</Link>
      ))}
    </div>
  );
}