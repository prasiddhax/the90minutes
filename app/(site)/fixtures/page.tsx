import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import LiveRefresh from "@/components/LiveRefresh";
import FixtureList from "@/components/views/FixtureList";
import CompetitionChips from "@/components/views/CompetitionChips";
import { PageTitle, Skeleton, Tabs } from "@/components/ui";
import { getCompetitions, getCurrentSeason, getMatchesBetween, getSeasonMatches, type MatchRow } from "@/lib/queries";

export const metadata: Metadata = { title: "Fixtures & results", description: "Nepali football fixtures, kick-off times (Nepal time), live scores and results for every competition.", alternates: { canonical: "/fixtures" } };
type Params = Promise<{ show?: string; c?: string }>;

export default function FixturesPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle title="Fixtures & results" />
      <Suspense fallback={<Skeleton height={400} />}>
        <AllFixtures searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AllFixtures({ searchParams }: { searchParams: Params }) {
  const { show, c } = await searchParams;
  await connection();
  const comps = await getCompetitions();

  let matches: MatchRow[];
  if (c) {
    const season = await getCurrentSeason(c);
    matches = season ? await getSeasonMatches(season.id) : [];
  } else {
    // All competitions: from a week ago to a month ahead
    matches = await getMatchesBetween(Date.now() - 7 * 86_400_000, Date.now() + 31 * 86_400_000);
  }

  if (show === "results") matches = matches.filter((m) => m.status === "finished").reverse();
  if (show === "upcoming") matches = matches.filter((m) => m.status === "scheduled" || m.status === "postponed");
  const keep = c ? `&c=${c}` : "";

  return (
    <>
      <LiveRefresh />
      <div className="max-w-sm">
        <CompetitionChips comps={comps} active={c} base="/fixtures" extra={show ? `&show=${show}` : ""} allLabel="All competitions" />
      </div>
      <div className="mt-5">
        <Tabs items={[
          { href: `/fixtures${keep ? `?${keep.slice(1)}` : ""}`, label: "All", active: !show },
          { href: `/fixtures?show=upcoming${keep}`, label: "Upcoming", active: show === "upcoming" },
          { href: `/fixtures?show=results${keep}`, label: "Results", active: show === "results" },
        ]} />
      </div>
      <div className="mt-6">
        <FixtureList matches={matches} groupBy={c ? "round" : "day"} />
      </div>
    </>
  );
}
