import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import LeadersList from "@/components/views/LeadersList";
import CompetitionChips from "@/components/views/CompetitionChips";
import { AdSlot, Chips, PageTitle, Skeleton } from "@/components/ui";
import { getCompetitions, getCurrentSeason, getLeaders } from "@/lib/queries";

export const metadata: Metadata = { title: "Player stats", description: "Top scorers, assists and discipline in Nepali football, by competition and season.", alternates: { canonical: "/stats" } };

const TABS = { goals: "Goals", assists: "Assists", yellow: "Yellow cards", red: "Red cards" } as const;
type Kind = keyof typeof TABS;
type Params = Promise<{ type?: string; c?: string }>;

export default function StatsPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle title="Player stats" />
      <Suspense fallback={<Skeleton height={500} />}>
        <Leaders searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Leaders({ searchParams }: { searchParams: Params }) {
  const { type, c } = await searchParams;
  await connection();
  const kind: Kind = type && type in TABS ? (type as Kind) : "goals";
  const comps = await getCompetitions();
  const slug = c ?? comps.find((x) => x.type === "league")?.slug;
  const season = slug ? await getCurrentSeason(slug) : null;
  const rows = await getLeaders(kind, 20, season?.competition.id, season?.id);

  return (
    <>
      <CompetitionChips comps={comps} active={slug} base="/stats" extra={`&type=${kind}`} />
      <div className="mt-3">
        <Chips items={(Object.keys(TABS) as Kind[]).map((k) => ({ href: `/stats?type=${k}${slug ? `&c=${slug}` : ""}`, label: TABS[k], active: k === kind }))} />
      </div>
      {season && <p className="mt-4 label-caps text-ink-soft">{season.competition.name} · {season.name}</p>}
      <div className="mt-3 md:grid md:grid-cols-[1fr_380px] md:gap-10">
        <LeadersList rows={rows} />
        <aside className="mt-6 md:mt-0"><AdSlot height={600} /></aside>
      </div>
    </>
  );
}
