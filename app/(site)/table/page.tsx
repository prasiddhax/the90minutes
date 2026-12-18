import { Suspense } from "react";
import type { Metadata } from "next";
import StandingsTable from "@/components/StandingsTable";
import CompetitionChips from "@/components/views/CompetitionChips";
import { Chips, Empty, PageTitle, Skeleton } from "@/components/ui";
import { getCompetitions, getCurrentSeason, getForm, getStandings } from "@/lib/queries";

export const metadata: Metadata = { title: "League tables", description: "Live Nepali football league tables: Nepal Football League, A Division, women’s league and more — points, goal difference and form.", alternates: { canonical: "/table" } };
type Params = Promise<{ view?: string; c?: string }>;

export default function TablePage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-3xl px-4 md:px-6">
      <PageTitle title="Tables" />
      <Suspense fallback={<Skeleton height={560} />}>
        <FullTable searchParams={searchParams} />
      </Suspense>
      <div className="mt-4 space-y-2 text-sm text-ink-soft">
        <p className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-win" /> Top of the table</p>
        <p className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-brand" /> Bottom two</p>
        <p>P Played · W Won · D Drawn · L Lost · GD Goal difference · Pts Points</p>
      </div>
    </main>
  );
}

async function FullTable({ searchParams }: { searchParams: Params }) {
  const { view, c } = await searchParams;
  const leagues = (await getCompetitions()).filter((x) => x.type === "league");
  const season = await getCurrentSeason(c ?? leagues[0]?.slug);
  if (!season) return <Empty text="No active season." />;
  const isForm = view === "form";
  const [rows, form] = await Promise.all([getStandings(season.id), isForm ? getForm(season.id) : Promise.resolve(undefined)]);
  const keep = `&c=${season.competition.slug}`;

  return (
    <>
      <CompetitionChips comps={leagues} active={season.competition.slug} base="/table" extra={isForm ? "&view=form" : ""} />
      <div className="mb-4 mt-4 flex items-center justify-between gap-3">
        <Chips items={[
          { href: `/table?${keep.slice(1)}`, label: "Table", active: !isForm },
          { href: `/table?view=form${keep}`, label: "Form", active: isForm },
        ]} />
        <span className="label-caps text-ink-soft">{season.competition.name} · {season.name}</span>
      </div>
      <StandingsTable rows={rows} mode={isForm ? "form" : "full"} form={form} />
    </>
  );
}
