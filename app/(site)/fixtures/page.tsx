import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import MatchCard from "@/components/MatchCard";
import LiveRefresh from "@/components/LiveRefresh";
import { Chips, Empty, PageTitle, Skeleton } from "@/components/ui";
import { getCurrentSeason, getSeasonMatches, type MatchRow } from "@/lib/queries";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "Fixtures & results" };

type Params = Promise<{ show?: string }>;

export default function FixturesPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle eyebrow="Nepal Football League" title="Fixtures & results" />
      <Suspense fallback={<Skeleton height={400} />}>
        <AllFixtures searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AllFixtures({ searchParams }: { searchParams: Params }) {
  const { show } = await searchParams;
  await connection();
  const season = await getCurrentSeason();
  if (!season) return <Empty text="No active season." />;

  let matches = await getSeasonMatches(season.id);
  if (show === "results") matches = matches.filter((m) => m.status === "finished").reverse();
  if (show === "upcoming") matches = matches.filter((m) => m.status === "scheduled" || m.status === "postponed");

  // Group: round -> day -> matches
  const rounds = new Map<number, Map<string, MatchRow[]>>();
  for (const m of matches) {
    const round = m.round ?? 0;
    const day = formatDay(m.kickoff_at);
    if (!rounds.has(round)) rounds.set(round, new Map());
    const days = rounds.get(round)!;
    days.set(day, [...(days.get(day) ?? []), m]);
  }

  return (
    <>
      <LiveRefresh />
      <Chips items={[
        { href: "/fixtures", label: "All", active: !show },
        { href: "/fixtures?show=upcoming", label: "Upcoming", active: show === "upcoming" },
        { href: "/fixtures?show=results", label: "Results", active: show === "results" },
      ]} />

      {matches.length === 0 && <div className="mt-6"><Empty text="Nothing here yet — fixtures appear once they're announced." /></div>}

      <div className="mt-6 space-y-10">
        {[...rounds.entries()].map(([round, days]) => (
          <section key={round}>
            <h2 className="font-display text-[28px] font-semibold uppercase">{round ? `Round ${round}` : "Matches"}</h2>
            {[...days.entries()].map(([day, list]) => (
              <div key={day} className="mt-4">
                <p className="mb-3 label-caps text-ink-soft">{day}</p>
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {list.map((m) => <MatchCard key={m.id} match={m} />)}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
