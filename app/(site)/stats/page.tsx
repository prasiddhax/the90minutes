import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import LeadersList from "@/components/views/LeadersList";
import CompetitionChips from "@/components/views/CompetitionChips";
import { AdSlot, PageTitle, Segmented, Skeleton, Tabs } from "@/components/ui";
import FilterSelect from "@/components/filters/FilterSelect";
import { getCompetitions, getCurrentSeason, getLeaders, type LeaderKind } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Player stats",
  description: "Top scorers, assists, clean sheets and discipline in Nepali football — by competition, this season and all-time.",
  alternates: { canonical: "/stats" },
};

const TABS: Record<LeaderKind, string> = { goals: "Goals", assists: "Assists", clean_sheets: "Clean sheets", yellow: "Yellow cards", red: "Red cards" };
type Params = Promise<{ type?: string; c?: string; scope?: string; g?: string }>;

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
  const { type, c, scope, g } = await searchParams;
  const gender = g === "women" ? "women" : g === "men" ? "men" : undefined;
  const national = c === "national";
  await connection();
  const kind: LeaderKind = type && type in TABS ? (type as LeaderKind) : "goals";
  const allTime = scope === "alltime";
  const comps = (await getCompetitions()).filter((x) => !gender || x.gender === gender);
  const season = c && !national ? await getCurrentSeason(c) : null;
  const rows = await getLeaders(kind, 25, season?.competition.id, allTime ? undefined : season?.id, { national, gender });

  const link = (p: { type?: string; c?: string; scope?: string; g?: string }) => {
    const q = new URLSearchParams(Object.entries({ type: kind, c, scope, g: gender, ...p }).filter(([, v]) => v) as [string, string][]);
    return `/stats?${q}`;
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:flex md:items-end">
        <div className="md:w-48">
          <FilterSelect label="Players" options={[
            { href: link({ g: "", c: "" }), label: "Men & women", active: !gender },
            { href: link({ g: "men", c: "" }), label: "Men", active: gender === "men" },
            { href: link({ g: "women", c: "" }), label: "Women", active: gender === "women" },
          ]} />
        </div>
        <div className="md:w-72">
          <CompetitionChips comps={comps} active={c} base="/stats" allLabel="All competitions" extra={`&type=${kind}${allTime ? "&scope=alltime" : ""}${gender ? `&g=${gender}` : ""}`}
            more={[{ href: link({ c: "national", scope: "" }), label: gender === "women" ? "Nepal Women — all matches" : gender === "men" ? "Nepal Men — all matches" : "Nepal — all national team matches", active: national, group: "National teams" }]} />
        </div>
        <div className="col-span-2 md:ml-auto">
          <Segmented items={[
            { href: link({ scope: "" }), label: c && !national ? "This season" : "All seasons", active: !allTime },
            { href: link({ scope: "alltime" }), label: "All-time", active: allTime },
          ]} />
        </div>
      </div>
      <div className="mt-6">
        <Tabs items={(Object.keys(TABS) as LeaderKind[]).map((k) => ({ href: link({ type: k }), label: TABS[k], active: k === kind }))} />
      </div>
      <p className="mt-4 label-caps text-ink-soft">
        {gender === "women" ? "Women · " : gender === "men" ? "Men · " : ""}{national ? "National team · all international matches" : season ? season.competition.name : "All competitions"} · {allTime ? "All-time" : season ? season.name : "Every season on record"}
        {kind === "clean_sheets" && " · goalkeeper chosen for each match"}
        {!c && allTime && (kind === "goals" || kind === "assists") && " · includes career history before the site"}
      </p>
      <div className="mt-3 md:grid md:grid-cols-[1fr_380px] md:gap-10">
        <LeadersList rows={rows} />
        <aside className="mt-6 md:mt-0"><AdSlot height={600} /></aside>
      </div>
    </>
  );
}
