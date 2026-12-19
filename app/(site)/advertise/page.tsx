import type { Metadata } from "next";
import Link from "next/link";
import Hero, { Heading } from "@/components/pages/Hero";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Advertise with us",
  description: "Put your brand in front of Nepali football fans on match day: homepage banners, live match-centre sponsorship, competition and club hub partnerships, and social content.",
  alternates: { canonical: "/advertise" },
};

const mail = (subject: string) => `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;

const FORMATS = [
  ["Match centre partner", "“Live scores presented by…” on every match page, where fans keep refreshing for 90 minutes.", "Highest attention"],
  ["Homepage banner", "Your brand on the front page, above and between the day's matches and headlines.", "Biggest reach"],
  ["Competition hub takeover", "Own a whole competition hub — /nfl, /saff — with your brand in the header for the season.", "Season-long"],
  ["Feature sponsor", "Present Team of the Week, Player of the Match voting or the live auction tracker.", "Fan favourite"],
  ["Club page partner", "Sponsor coverage of a club or the Nepal national teams — perfect for local brands.", "Targeted"],
  ["Social & video", "Branded posts, reels and match graphics across our Facebook, Instagram, TikTok and YouTube.", "Shareable"],
] as const;

const WHY = [
  ["Match-day moments", "Fans come to us when it matters — kick-off, goals, full time — not just to scroll past."],
  ["A young, passionate audience", "Football is the sport of Nepal's young, mobile-first generation. That's who we're built for."],
  ["Brand-safe & independent", "Clean, professional sports journalism. Your logo sits next to football, nothing else."],
  ["Built for phones", "Fast pages and ad slots designed for mobile, where your customers actually are."],
] as const;

const STEPS = [
  ["Tell us your goal", "Launch, awareness, a match-day offer — and your budget."],
  ["Get a proposal", "We suggest the right mix of placements and dates, with rates."],
  ["Go live", "Send your creative or let us design it. We report back after the campaign."],
] as const;

export default function Page() {
  return (
    <main>
      <Hero kicker="Advertise" title={<>Put your brand<br />on match day.</>}
        lead="Reach Nepali football fans at the moments they care most — live scores, big results, transfer news and the national team.">
        <div className="flex flex-wrap gap-3">
          <a href={mail("Advertising enquiry")} className="rounded-md bg-white px-6 py-3.5 label-caps text-brand transition hover:bg-ink hover:text-white">Get our rates</a>
          <a href="#formats" className="rounded-md border border-white/50 px-6 py-3.5 label-caps transition hover:bg-white hover:text-brand">See ad formats ↓</a>
        </div>
      </Hero>

      {/* Why */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
        <Heading kicker="Why The Ninety Minutes" title="Fans who are paying attention" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map(([t, d], i) => (
            <div key={t} className="rounded-xl border border-line bg-surface p-6">
              <p className="font-display text-5xl font-bold text-brand/25">{String(i + 1).padStart(2, "0")}</p>
              <p className="mt-4 font-display text-2xl font-bold uppercase leading-tight">{t}</p>
              <p className="mt-2 leading-7 text-ink-soft">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Formats */}
      <section id="formats" className="scroll-mt-20 bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <p className="label-caps text-brand">Ad formats</p>
          <h2 className="mb-10 font-display text-[36px] font-bold uppercase leading-none md:text-[48px]">Pick your pitch</h2>
          <div className="grid gap-px overflow-hidden rounded-xl bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {FORMATS.map(([t, d, tag]) => (
              <a key={t} href={mail(`Advertising: ${t}`)} className="group bg-ink p-6 transition hover:bg-brand">
                <span className="inline-block rounded-full border border-white/25 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider">{tag}</span>
                <p className="mt-6 font-display text-3xl font-bold uppercase leading-none">{t}</p>
                <p className="mt-3 leading-7 text-white/70 group-hover:text-white/90">{d}</p>
                <p className="mt-6 label-caps text-brand group-hover:text-white">Ask about this →</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
        <Heading kicker="How it works" title="Three steps to kick-off" />
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="relative rounded-xl bg-surface p-6 ring-1 ring-line">
              <span className="grid size-12 place-items-center rounded-full bg-brand font-display text-2xl font-bold text-white">{i + 1}</span>
              <p className="mt-5 font-display text-2xl font-bold uppercase">{t}</p>
              <p className="mt-2 leading-7 text-ink-soft">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 md:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-brand p-8 text-white md:flex-row md:items-center md:p-12">
          <div>
            <p className="font-display text-4xl font-bold uppercase leading-none md:text-5xl">Ready to be part of the game?</p>
            <p className="mt-3 text-white/90">Email us and we&apos;ll reply with rates and available dates.</p>
          </div>
          <div className="flex flex-col gap-2">
            <a href={mail("Advertising enquiry")} className="rounded-md bg-white px-6 py-3.5 text-center label-caps text-brand transition hover:bg-ink hover:text-white">{SITE.email}</a>
            <Link href="/contact" className="text-center text-sm underline-offset-2 hover:underline">Other ways to reach us</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
