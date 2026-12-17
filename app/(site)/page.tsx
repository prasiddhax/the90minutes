import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import MatchCard from "@/components/MatchCard";
import Countdown from "@/components/Countdown";
import StandingsTable from "@/components/StandingsTable";
import LiveRefresh from "@/components/LiveRefresh";
import Crest from "@/components/Crest";
import { NewsCardCompact, NewsCardLarge } from "@/components/NewsCard";
import { AdSlot, Empty, Section, Skeleton } from "@/components/ui";
import { getCurrentSeason, getFeaturedArticle, getFirstMatch, getLatestArticles, getLeaders, getStandings, getTodaysMatches } from "@/lib/queries";
import { formatKickoff } from "@/lib/format";

export default function Home() {
  return (
    <main>
      <Suspense fallback={null}>
        <SeasonCountdown />
      </Suspense>

      <div className="mx-auto max-w-6xl px-4 md:grid md:grid-cols-[1fr_380px] md:gap-10 md:px-6">
        <div>
          <Section title="Today's matches" link={{ href: "/fixtures", label: "All fixtures" }}>
            <Suspense fallback={<Skeleton count={2} height={136} />}>
              <TodaysMatches />
            </Suspense>
          </Section>

          <Suspense fallback={<Section title="Top story"><Skeleton height={360} /></Section>}>
            <News />
          </Suspense>
        </div>

        <aside>
          <Section title="League table" link={{ href: "/table", label: "Full table" }}>
            <Suspense fallback={<Skeleton height={480} />}>
              <MiniTable />
            </Suspense>
          </Section>

          <Section title="Top scorers" link={{ href: "/stats", label: "All stats" }}>
            <Suspense fallback={<Skeleton height={200} />}>
              <TopScorers />
            </Suspense>
          </Section>

          <div className="pt-6">
            <AdSlot />
          </div>
        </aside>
      </div>
    </main>
  );
}

async function SeasonCountdown() {
  await connection();
  const season = await getCurrentSeason();
  if (!season?.starts_at || new Date(season.starts_at).getTime() <= Date.now()) return null;
  const first = await getFirstMatch(season.id);
  return (
    <Countdown
      target={season.starts_at}
      eyebrow={`${season.competition.name} ${season.name}`}
      title="Season kicks off in"
      note={first ? `First match: ${first.home.name} vs ${first.away.name} · ${formatKickoff(first.kickoff_at)}` : undefined}
    />
  );
}

async function TodaysMatches() {
  await connection();
  const matches = await getTodaysMatches();
  if (matches.length === 0) return <Empty title="No matches today" link={{ href: "/fixtures", label: "See fixtures" }} />;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <LiveRefresh />
      {matches.map((m) => <MatchCard key={m.id} match={m} />)}
    </div>
  );
}

async function News() {
  await connection();
  const [featured, latest] = await Promise.all([getFeaturedArticle(), getLatestArticles(6)]);
  const top = featured ?? latest[0];
  const rest = latest.filter((a) => a.id !== top?.id).slice(0, 4);

  if (!top) {
    return (
      <Section title="Latest news">
        <Empty text="First stories coming soon." />
      </Section>
    );
  }

  return (
    <>
      <Section title="Top story">
        <NewsCardLarge article={top} />
      </Section>
      {rest.length > 0 && (
        <Section title="Latest news" link={{ href: "/news", label: "More" }}>
          <div className="space-y-5">
            {rest.map((a) => <NewsCardCompact key={a.id} article={a} />)}
          </div>
        </Section>
      )}
    </>
  );
}

async function MiniTable() {
  await connection();
  const season = await getCurrentSeason();
  if (!season) return null;
  return <StandingsTable rows={await getStandings(season.id)} mode="compact" />;
}

async function TopScorers() {
  await connection();
  const leaders = await getLeaders("goals", 5);
  if (leaders.length === 0) return <Empty text="Goals will appear here after the first matches." />;
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      {leaders.map((l, i) => (
        <Link key={l.player.id} href={`/players/${l.player.slug}`} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0 hover:bg-page">
          <span className="w-4 text-ink-soft">{i + 1}</span>
          <Crest url={l.club?.crest_url} name={l.club?.name ?? ""} size={22} />
          <span className="flex-1">
            <span className="block font-semibold leading-5">{l.player.name}</span>
            <span className="block text-xs text-ink-soft">{l.club?.name}</span>
          </span>
          <span className="font-display text-2xl font-bold">{l.value}</span>
        </Link>
      ))}
    </div>
  );
}
