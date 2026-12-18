import Link from "next/link";
import { cacheLife } from "next/cache";
import { SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 md:flex-row md:justify-between md:px-6">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.svg" alt={SITE.name} className="h-20 w-auto" />
          <p className="mt-3 text-sm opacity-70">{SITE.tagline}</p>
          <a href={`mailto:${SITE.email}`} className="mt-1 block text-sm opacity-70 hover:opacity-100">{SITE.email}</a>
        </div>
        <div className="grid grid-cols-2 gap-8 text-sm md:grid-cols-3">
          <Col title="Explore" items={[["News", "/news"], ["Fixtures", "/fixtures"], ["Tables", "/table"], ["Competitions", "/competitions"], ["Nepal", "/nepal/men"], ["Stats", "/stats"], ["Auction", "/auction"]]} />
          <div className="space-y-2">
            <p className="label-caps">Follow</p>
            {SITE.social.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener me" className="block opacity-70 hover:opacity-100">{s.label}</a>
            ))}
          </div>
          <Col title="Company" items={[["About", "/about"], ["Advertise", "/advertise"], ["Contact", "/contact"]]} />
        </div>
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-xs uppercase tracking-wider text-white/60">
        © <Year /> {SITE.name}. All rights reserved.
        <span className="mx-2">·</span>
        Developed by{" "}
        <a href="https://www.griffitystudios.com/" target="_blank" rel="noopener" className="font-semibold text-[#dba039] underline-offset-2 hover:underline">Griffity Studios</a>
      </p>
    </footer>
  );
}

// The current year — refreshed daily, so it changes by itself every January
async function Year() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

function Col({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div className="space-y-2">
      <p className="label-caps">{title}</p>
      {items.map(([label, href]) => (
        <Link key={label} href={href} className="block opacity-70 hover:opacity-100">{label}</Link>
      ))}
    </div>
  );
}
