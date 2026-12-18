import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import LiveRefresh from "@/components/LiveRefresh";
import SeasonTables from "@/components/views/SeasonTables";
import FixtureList from "@/components/views/FixtureList";
import LeadersList from "@/components/views/LeadersList";
import { NewsCardCompact } from "@/components/NewsCard";
import { Tabs, Empty, PageTitle, Section, Skeleton } from "@/components/ui";
import type { Metadata } from "next";
import { getCompetition, getCurrentSeason, getLatestArticles, getLeaders, getSeasonTables } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCompetition(slug);
  if (!c) return { title: "Competition not found", robots: { index: false } };
  const description = `${c.name}: fixtures, results, ${c.type === "league" ? "league table, " : ""}top scorers and news.`;
  return { title: `${c.name} — fixtures, results & table`, description, alternates: { canonical: `/competitions/${c.slug}` }, openGraph: { title: c.name, description, url: `/competitions/${c.slug}` } };
}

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
  const hubComp = await getCompetition(slug);
  if (hubComp?.hub_slug) permanentRedirect(`/${hubComp.hub_slug}${tab && tab !== "fixtures" ? `?tab=${tab}` : "?tab=fixtures"}`);
  const season = await getCurrentSeason(slug);
  if (!season) notFound();
  const comp = season.competition;
  const { stages, blocks, matches } = await getSeasonTables(season.id);
  const hasTables = stages.some((st) => st.type !== "friendly");
  const tableLabel = stages.some((st) => st.type === "groups") ? "Groups & knockout" : stages.some((st) => st.type === "knockout") && !stages.some((st) => st.type === "league") ? "Bracket" : "Table";

  const tabs = [
    { key: "fixtures", label: "Fixtures & results" },
    ...(hasTables ? [{ key: "table", label: tableLabel }] : []),
    { key: "stats", label: "Stats" },
  ];

  return (
    <>
      <PageTitle eyebrow={`${comp.gender === "women" ? "Women" : "Men"} · ${season.name}`} title={comp.name} />
      <Tabs items={tabs.map((t) => ({ href: `/competitions/${slug}?tab=${t.key}`, label: t.label, active: t.key === tab }))} />

      <div className="mt-6 md:grid md:grid-cols-[1fr_340px] md:gap-10">
        <div>
          {tab === "table" && hasTables && <SeasonTables stages={stages} blocks={blocks} matches={matches} />}
          {tab === "stats" && <Stats competitionId={comp.id} seasonId={season.id} />}
          {tab !== "table" && tab !== "stats" && (
            <>
              <LiveRefresh />
              <FixtureList matches={matches} />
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
