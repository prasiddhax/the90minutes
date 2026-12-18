import { Suspense } from "react";
import type { Metadata } from "next";
import SeasonTables from "@/components/views/SeasonTables";
import CompetitionChips from "@/components/views/CompetitionChips";
import { Empty, PageTitle, Segmented, Skeleton } from "@/components/ui";
import { getCompetitions, getCurrentSeason, getForm, getSeasonTables } from "@/lib/queries";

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
        <p className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-brand" /> Relegation places (where the competition has them)</p>
        <p>P Played · W Won · D Drawn · L Lost · GD Goal difference · Pts Points</p>
      </div>
    </main>
  );
}

async function FullTable({ searchParams }: { searchParams: Params }) {
  const { view, c } = await searchParams;
  const leagues = await getCompetitions();
  const season = await getCurrentSeason(c ?? leagues[0]?.slug);
  if (!season) return <Empty text="No active season." />;
  const isForm = view === "form";
  const [{ stages, blocks, matches }, form] = await Promise.all([getSeasonTables(season.id), isForm ? getForm(season.id) : Promise.resolve(undefined)]);
  const keep = `&c=${season.competition.slug}`;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:w-80">
          <CompetitionChips comps={leagues} active={season.competition.slug} base="/table" extra={isForm ? "&view=form" : ""} />
        </div>
        <Segmented items={[
          { href: `/table?${keep.slice(1)}`, label: "Table", active: !isForm },
          { href: `/table?view=form${keep}`, label: "Form", active: isForm },
        ]} />
      </div>
      <p className="mb-3 label-caps text-ink-soft">{season.competition.name} · {season.name}</p>
      <SeasonTables stages={stages} blocks={blocks} matches={matches} mode={isForm ? "form" : "full"} form={form} />
    </>
  );
}
