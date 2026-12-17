import Link from "next/link";

// Put your real social links here
const SOCIAL: [string, string][] = [
  ["Facebook", "https://facebook.com/"],
  ["Instagram", "https://instagram.com/"],
  ["TikTok", "https://tiktok.com/"],
  ["YouTube", "https://youtube.com/"],
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:flex-row md:justify-between md:px-6">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.svg" alt="The 90 Minutes" className="h-20 w-auto" />
          <p className="mt-3 text-sm opacity-70">Every story from Nepali football.</p>
        </div>
        <div className="grid grid-cols-2 gap-8 text-sm md:grid-cols-3">
          <Col title="Explore" items={[["News", "/news"], ["Fixtures", "/fixtures"], ["Table", "/table"], ["Clubs", "/clubs"], ["Stats", "/stats"]]} />
          <Col title="Follow" items={SOCIAL} external />
          <Col title="Company" items={[["About", "/about"], ["Advertise", "/advertise"], ["Contact", "/contact"]]} />
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs opacity-50">© The 90 Minutes</p>
    </footer>
  );
}

function Col({ title, items, external = false }: { title: string; items: [string, string][]; external?: boolean }) {
  return (
    <div className="space-y-2">
      <p className="label-caps">{title}</p>
      {items.map(([label, href]) => (
        <Link key={label} href={href} className="block opacity-70 hover:opacity-100" {...(external ? { target: "_blank", rel: "noopener" } : {})}>
          {label}
        </Link>
      ))}
    </div>
  );
}
