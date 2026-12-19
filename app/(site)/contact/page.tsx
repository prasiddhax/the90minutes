import type { Metadata } from "next";
import Hero from "@/components/pages/Hero";
import MessageForm from "@/components/pages/MessageForm";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Story tips, corrections, advertising, club partnerships or joining the team — get in touch with The Ninety Minutes.",
  alternates: { canonical: "/contact" },
};

const mail = (subject: string) => `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;

const REASONS = [
  ["📣", "Story tip", "Heard something? Transfers, team news, what's happening at your local club. We protect our sources."],
  ["✏️", "Correction", "Wrong score, misspelt name, outdated squad? Tell us and we'll fix it fast."],
  ["💼", "Advertising", "Put your brand in front of Nepali football fans on match day."],
  ["🤝", "Clubs & leagues", "Send us fixtures, squads, photos and press releases — we'll keep your page up to date."],
  ["📸", "Join the team", "Reporters, photographers, video creators — especially outside Kathmandu."],
] as const;

export default function Page() {
  return (
    <main>
      <Hero kicker="Contact" title={<>Talk to<br />the 90.</>} lead="Story tip, correction, partnership or just a strong opinion about last night's match — we read everything.">
        <a href={mail("Hello")} className="inline-block rounded-md bg-white px-6 py-3.5 font-display text-xl font-semibold text-brand transition hover:bg-ink hover:text-white">{SITE.email}</a>
      </Hero>

      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="label-caps text-brand-dark">What can we help with?</p>
            <h2 className="mb-6 font-display text-[36px] font-bold uppercase leading-none md:text-[48px]">Pick a reason</h2>
            <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
              {REASONS.map(([icon, t, d]) => (
                <a key={t} href={mail(t)} className="group flex items-start gap-4 p-5 transition hover:bg-page">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-subtle text-2xl">{icon}</span>
                  <span className="flex-1">
                    <span className="block font-display text-2xl font-bold uppercase leading-tight group-hover:text-brand">{t}</span>
                    <span className="block leading-7 text-ink-soft">{d}</span>
                  </span>
                  <span aria-hidden className="mt-3 text-ink-soft transition group-hover:translate-x-1 group-hover:text-brand">→</span>
                </a>
              ))}
            </div>
          </div>
          <div className="space-y-6">
            <MessageForm email={SITE.email} topics={REASONS.map(([, t]) => t)} />
            <div className="rounded-2xl bg-ink p-6 text-white">
              <p className="label-caps opacity-60">Or find us on</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {SITE.social.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/25 px-4 py-2 label-caps transition hover:border-brand hover:bg-brand">{s.label}</a>
                ))}
              </div>
              <p className="mt-5 text-sm text-white/60">Covering football across all seven provinces of Nepal.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
