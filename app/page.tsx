import { Suspense } from "react";
import { connection } from "next/server";
import MatchCard from "@/components/MatchCard";
import { supabase } from "@/lib/supabase";

type MatchRow = {
  id: number;
  round: number | null;
  kickoff_at: string;
  status: "scheduled" | "live" | "halftime" | "finished" | "postponed";
  minute: number | null;
  home_score: number;
  away_score: number;
  home: { name: string };
  away: { name: string };
  season: { competition: { slug: string } };
};

// Show kick-off time in Nepal time, e.g. "SAT 4:15 PM"
function formatKickoff(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kathmandu",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  })
    .format(new Date(iso))
    .replace(",", "")
    .toUpperCase();
}

// The page itself: shows instantly
export default function Home() {
  return (
    <main className="mx-auto max-w-md space-y-3 p-4">
      <h1 className="font-display text-3xl font-bold uppercase">Matches</h1>
      <Suspense fallback={<MatchListSkeleton />}>
        <MatchList />
      </Suspense>
    </main>
  );
}

// Loads live data from Supabase on every visit
async function MatchList() {
  await connection(); // always fetch fresh — never cache live scores

  const { data, error } = await supabase
    .from("matches")
    .select(`
      id, round, kickoff_at, status, minute, home_score, away_score,
      home:clubs!home_club_id(name),
      away:clubs!away_club_id(name),
      season:seasons(competition:competitions(slug))
    `)
    .order("kickoff_at");

  if (error) {
    return <p className="text-brand">Couldn&apos;t load matches: {error.message}</p>;
  }

  const matches = (data ?? []) as unknown as MatchRow[];

  return (
    <>
      {matches.map((m) => {
        const status =
          m.status === "finished" ? "finished"
          : m.status === "live" || m.status === "halftime" ? "live"
          : "upcoming";

        return (
          <MatchCard
            key={m.id}
            competition={`${m.season.competition.slug.toUpperCase()} · Round ${m.round}`}
            status={status}
            kickoff={formatKickoff(m.kickoff_at)}
            minute={m.minute ?? undefined}
            home={{ name: m.home.name, score: m.home_score }}
            away={{ name: m.away.name, score: m.away_score }}
          />
        );
      })}
    </>
  );
}

// Grey placeholder cards while loading (from our Figma loading state)
function MatchListSkeleton() {
  return (
    <>
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-[136px] animate-pulse rounded-lg border border-line bg-surface" />
      ))}
    </>
  );
}