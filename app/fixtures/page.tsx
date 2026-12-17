import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import MatchCard from "@/components/MatchCard";
import { getCurrentSeason, getSeasonMatches, type MatchRow } from "@/lib/queries";
import { cardStatus, formatDay, formatKickoff } from "@/lib/format";

export const metadata: Metadata = { title: "Fixtures & results — The 90 Minutes" };

export default function FixturesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <p className="font-display text-[13px] font-semibold uppercase tracking-wider text-brand-dark">Nepal Football League</p>
      <h1 className="font-display text-[40px] font-bold uppercase leading-tight md:text-[56px]">Fixtures &amp; results</h1>

      <Suspense fallback={<div className="mt-6 h-[400px] animate-pulse rounded-lg bg-line" />}>
        <AllFixtures />
      </Suspense>
    </main>
  );
}

async function AllFixtures() {
  await connection();
  const season = await getCurrentSeason();
  if (!season) return <p className="mt-6">No active season.</p>;

  const matches = await getSeasonMatches(season.id);
  if (matches.length === 0) return <p className="mt-6 text-ink-soft">Fixtures will appear here once they&apos;re announced.</p>;

  // Group: round -> day -> matches
  const rounds = new Map<number, Map<string, MatchRow[]>>();
  for (const m of matches) {
    const round = m.round ?? 0;
    const day = formatDay(m.kickoff_at);
    if (!rounds.has(round)) rounds.set(round, new Map());
    const days = rounds.get(round)!;
    if (!days.has(day)) days.set(day, []);
    days.get(day)!.push(m);
  }

  return (
    <div className="mt-6 space-y-10">
      {[...rounds.entries()].map(([round, days]) => (
        <section key={round}>
          <h2 className="font-display text-[28px] font-semibold uppercase">Round {round}</h2>

          {[...days.entries()].map(([day, dayMatches]) => (
            <div key={day} className="mt-4">
              <p className="mb-3 font-display text-[13px] font-semibold uppercase tracking-wider text-ink-soft">{day}</p>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {dayMatches.map((m) => (
                  <MatchCard
                    key={m.id}
                    competition={`${m.season.competition.slug.toUpperCase()} · Round ${m.round}`}
                    status={cardStatus(m.status)}
                    kickoff={formatKickoff(m.kickoff_at)}
                    minute={m.minute ?? undefined}
                    home={{ name: m.home.name, score: m.home_score }}
                    away={{ name: m.away.name, score: m.away_score }}
                  />
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}