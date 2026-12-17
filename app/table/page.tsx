import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import StandingsTable from "@/components/StandingsTable";
import { getCurrentSeason, getStandings } from "@/lib/queries";

export const metadata: Metadata = { title: "League table — The 90 Minutes" };

export default function TablePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 md:px-6">
      <p className="font-display text-[13px] font-semibold uppercase tracking-wider text-brand-dark">Nepal Football League</p>
      <h1 className="font-display text-[40px] font-bold uppercase leading-tight md:text-[56px]">League table</h1>

      <div className="mt-6">
        <Suspense fallback={<div className="h-[520px] animate-pulse rounded-lg bg-line" />}>
          <FullTable />
        </Suspense>
      </div>

      <div className="mt-4 space-y-2 text-sm text-ink-soft">
        <Legend color="bg-win" label="Champions" />
        <Legend color="bg-brand" label="Bottom two" />
        <p>P Played · W Won · D Drawn · L Lost · GD Goal difference</p>
      </div>
    </main>
  );
}

async function FullTable() {
  await connection();
  const season = await getCurrentSeason();
  if (!season) return <p>No active season.</p>;
  const rows = await getStandings(season.id);
  return <StandingsTable rows={rows} />;
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <p className="flex items-center gap-2">
      <span className={`size-2.5 rounded-sm ${color}`} /> {label}
    </p>
  );
}