import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Hero, { Heading } from "@/components/pages/Hero";
import SiteNumbers from "@/components/pages/SiteNumbers";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About us",
  description: "The Ninety Minutes is an independent Nepali football media brand: live scores, tables, clubs, players, the national teams and the stories behind them.",
  alternates: { canonical: "/about" },
};

const COVER = [
  ["Live scores", "Every goal, card and sub, minute by minute.", "/fixtures"],
  ["Tables & stats", "Standings, top scorers, assists, clean sheets — all-time too.", "/table"],
  ["Club hubs", "Squads, honours, stadiums, coaches and club news.", "/clubs"],
  ["Players", "Profiles, careers and numbers for every player.", "/players"],
  ["The Nepal teams", "Men's and women's squads, fixtures and results.", "/nepal/men"],
  ["Player auction", "Every sale live, with purses and new squads.", "/auction"],
] as const;

const VALUES = [
  ["Independent", "We aren't owned by a club, a league or a federation. We call it as we see it."],
  ["Every division", "The NFL gets the headlines. A Division, B Division and the women's game get the same care."],
  ["Fans first", "Fast, free and built for your phone — so you know the score before your friend texts you."],
  ["Accuracy", "Got something wrong? We fix it and say so. Tell us anytime."],
] as const;

export default function Page() {
  return (
    <main>
      <Hero
        kicker="About us"
        title={<>Every story from<br />Nepali football.</>}
        lead="The Ninety Minutes is an independent football media brand for Nepal — the scores, the tables, the transfers and the people who make the game what it is."
      />

      {/* Manifesto */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1fr_1.2fr] md:px-6 md:py-24">
        <p className="font-display text-[34px] font-bold uppercase leading-[1.02] md:text-[44px]">
          A match lasts ninety minutes. <span className="text-brand">The story never stops.</span>
        </p>
        <div className="space-y-5 text-lg leading-8 text-ink-soft">
          <p>Nepali football deserves coverage as good as the passion in the stands at Dasharath Rangasala. Fans shouldn&apos;t have to dig through ten Facebook pages to find a score, a table or a team sheet.</p>
          <p>So we built one home for all of it: live match centres with a running clock, every competition from the Nepal Football League to the women&apos;s game, every club and every player — and the stories that numbers can&apos;t tell.</p>
        </div>
      </section>

      {/* Live numbers */}
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 md:px-6">
          <p className="mb-6 label-caps opacity-60">On the site right now</p>
          <Suspense fallback={<div className="h-32 animate-pulse rounded-xl bg-white/10" />}><SiteNumbers dark /></Suspense>
        </div>
      </section>

      {/* What we cover */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
        <Heading kicker="What we cover" title="All of Nepali football" />
        <div className="grid gap-px overflow-hidden rounded-xl bg-line sm:grid-cols-2 lg:grid-cols-3">
          {COVER.map(([t, d, href], i) => (
            <Link key={t} href={href} className="group bg-surface p-6 transition hover:bg-ink hover:text-white">
              <p className="font-display text-sm font-bold text-brand">0{i + 1}</p>
              <p className="mt-6 font-display text-3xl font-bold uppercase leading-none">{t}</p>
              <p className="mt-2 text-ink-soft transition group-hover:text-white/70">{d}</p>
              <p className="mt-6 label-caps opacity-0 transition group-hover:opacity-100">Open →</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
          <Heading kicker="What we stand for" title="How we work" />
          <div className="grid gap-8 md:grid-cols-4">
            {VALUES.map(([t, d]) => (
              <div key={t} className="border-t-4 border-brand pt-4">
                <p className="font-display text-2xl font-bold uppercase">{t}</p>
                <p className="mt-2 leading-7 text-ink-soft">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Follow + CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <Heading kicker="Follow the 90" title="Join the conversation" />
            <div className="grid grid-cols-2 gap-3">
              {SITE.social.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-4 font-display text-xl font-semibold uppercase transition hover:border-brand hover:text-brand">
                  {s.label}<span aria-hidden>↗</span>
                </a>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-2xl bg-ink p-8 text-white">
            <div>
              <p className="label-caps opacity-60">Work with us</p>
              <p className="mt-3 font-display text-4xl font-bold uppercase leading-none">Write, shoot or film football?</p>
              <p className="mt-4 text-white/70">We&apos;re always looking for reporters, photographers and creators across Nepal — especially outside Kathmandu.</p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/contact" className="rounded-md bg-brand px-5 py-3 label-caps">Get in touch</Link>
              <Link href="/advertise" className="rounded-md border border-white/30 px-5 py-3 label-caps hover:bg-white hover:text-ink">Advertise</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
