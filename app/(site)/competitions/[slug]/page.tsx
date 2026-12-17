import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import LiveRefresh from "@/components/LiveRefresh";
import StandingsTable from "@/components/StandingsTable";
import FixtureList from "@/components/views/FixtureList";
import LeadersList from "@/components/views/LeadersList";
import { NewsCardCompact } from "@/components/NewsCard";
import { Chips, Empty, PageTitle, Section, Skeleton } from "@/components/ui";
import { getCurrentSeason, getLatestArticles, getLeaders, getSeasonMatches, getStandings } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> };

// One competition: Fixtures · Table · Stats
export default function CompetitionPage(props: Props) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <Suspense fallback={<div className="pt-6"><Skeleton height={500} /></div>}>
        <View {...props} />
      </Suspense>
    </main>
  );
}

async function View({ params, searchParams }: Props) {
  const { slug } = await params;
  const { tab = "fixtures" } = await searchParams;
  await connection();
  const season = await getCurrentSeason(slug);
  if (!season) notFound();
  const comp = season.competition;
  const isLeague = comp.type === "league";

  const tabs = [
    { key: "fixtures", label: "Fixtures & results" },
    ...(isLeague ? [{ key: "table", label: "Table" }] : []),
    { key: "stats", label: "Stats" },
  ];

  return (
    <>
      <title>{`${comp.name} — The 90 Minutes`}</title>
      <PageTitle eyebrow={`${comp.gender === "women" ? "Women" : "Men"} · ${season.name}`} title={comp.name} />
      <Chips items={tabs.map((t) => ({ href: `/competitions/${slug}?tab=${t.key}`, label: t.label, active: t.key === tab }))} />

      <div className="mt-6 md:grid md:grid-cols-[1fr_340px] md:gap-10">
        <div>
          {tab === "table" && isLeague && <StandingsTable rows={await getStandings(season.id)} />}
          {tab === "stats" && <Stats competitionId={comp.id} seasonId={season.id} />}
          {tab !== "table" && tab !== "stats" && (
            <>
              <LiveRefresh />
              <FixtureList matches={await getSeasonMatches(season.id)} />
            </>
          )}
        </div>
        <aside>
          <Suspense fallback={<Skeleton height={300} />}>
            <CompNews name={comp.name} />
          </Suspense>
        </aside>
      </div>
    </>
  );
}

async function Stats({ competitionId, seasonId }: { competitionId: number; seasonId: number }) {
  const [goals, assists] = await Promise.all([getLeaders("goals", 10, competitionId, seasonId), getLeaders("assists", 10, competitionId, seasonId)]);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div><p className="mb-2 label-caps text-ink-soft">Top scorers</p><LeadersList rows={goals} compact /></div>
      <div><p className="mb-2 label-caps text-ink-soft">Most assists</p><LeadersList rows={assists} compact /></div>
    </div>
  );
}

async function CompNews({ name }: { name: string }) {
  const articles = await getLatestArticles(4, name);
  return (
    <Section title="News" className="md:pt-0">
      {articles.length ? <div className="space-y-5">{articles.map((a) => <NewsCardCompact key={a.id} article={a} />)}</div>
        : <Empty text={`Tag articles with the category “${name}” to show them here.`} />}
    </Section>
  );
}
