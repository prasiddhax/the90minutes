import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import CompetitionChips from "@/components/views/CompetitionChips";
import { Empty, PageTitle, Skeleton } from "@/components/ui";
import { getClubs, getClubsByCompetition, type Club } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Clubs",
  description: "Every Nepali football club — Nepal Football League, A Division, B Division and more. Squads, fixtures, results and news.",
  alternates: { canonical: "/clubs" },
};

type Params = Promise<{ c?: string }>;

export default function ClubsPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle title="Clubs" />
      <Suspense fallback={<Skeleton height={400} />}>
        <ClubDirectory searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ClubDirectory({ searchParams }: { searchParams: Params }) {
  const { c } = await searchParams;
  await connection();
  const [clubs, byComp] = await Promise.all([getClubs(), getClubsByCompetition()]);
  const comps = byComp.map((x) => x.competition);
  const sections = (c ? byComp.filter((x) => x.competition.slug === c) : byComp)
    .map((x) => ({ title: x.competition.name, list: clubs.filter((cl) => x.teamIds.includes(cl.id)) }))
    .filter((x) => x.list.length > 0);

  // Clubs not entered in any competition yet
  if (!c) {
    const placed = new Set(byComp.flatMap((x) => x.teamIds));
    const others = clubs.filter((cl) => !placed.has(cl.id));
    if (others.length) sections.push({ title: "Other clubs", list: others });
  }

  return (
    <>
      <div className="max-w-sm"><CompetitionChips comps={comps} active={c} base="/clubs" allLabel="All clubs" /></div>
      <div className="mt-6 space-y-10">
        {sections.length === 0 && <Empty text="No clubs in this competition yet. Add them in Admin → Competitions → Teams." />}
        {sections.map((s) => (
          <section key={s.title}>
            {(!c || sections.length > 1) && <h2 className="mb-3 font-display text-[28px] font-semibold uppercase">{s.title}</h2>}
            <Grid clubs={s.list} />
          </section>
        ))}
      </div>
    </>
  );
}

function Grid({ clubs }: { clubs: Club[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
      {clubs.map((cl) => (
        <Link key={cl.id} href={`/clubs/${cl.slug}`} className="flex flex-col items-center gap-3 rounded-lg border border-line bg-surface px-2 pb-4 pt-6 text-center transition hover:border-ink-soft">
          <Crest url={cl.crest_url} name={cl.name} size={64} />
          <span>
            <span className="block font-display text-xl font-semibold leading-tight">{cl.name}</span>
            {cl.city && <span className="text-sm text-ink-soft">{cl.city}</span>}
          </span>
        </Link>
      ))}
    </div>
  );
}
