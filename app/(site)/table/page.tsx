import { Suspense } from "react";
import type { Metadata } from "next";
import StandingsTable from "@/components/StandingsTable";
import { Chips, PageTitle, Skeleton } from "@/components/ui";
import { getCurrentSeason, getForm, getStandings } from "@/lib/queries";

export const metadata: Metadata = { title: "League table" };

export default function TablePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  return (
    <main className="mx-auto max-w-3xl px-4 md:px-6">
      <PageTitle eyebrow="Nepal Football League" title="League table" />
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

async function FullTable({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const season = await getCurrentSeason();
  if (!season) return <p>No active season.</p>;
  const isForm = view === "form";
  const [rows, form] = await Promise.all([getStandings(season.id), isForm ? getForm(season.id) : Promise.resolve(undefined)]);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Chips items={[
          { href: "/table", label: "Table", active: !isForm },
          { href: "/table?view=form", label: "Form", active: isForm },
        ]} />
        <span className="label-caps text-ink-soft">{season.name}</span>
      </div>
      <StandingsTable rows={rows} mode={isForm ? "form" : "full"} form={form} />
    </>
  );
}
