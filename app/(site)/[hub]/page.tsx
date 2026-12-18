import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Countdown from "@/components/Countdown";
import Crest from "@/components/Crest";
import LiveRefresh from "@/components/LiveRefresh";
import MatchCard from "@/components/MatchCard";
import Pitch from "@/components/Pitch";
import { NewsCardCompact, NewsCardLarge } from "@/components/NewsCard";
import FixtureList from "@/components/views/FixtureList";
import LeadersList from "@/components/views/LeadersList";
import SeasonTables from "@/components/views/SeasonTables";
import { Empty, Section, Skeleton, Tabs } from "@/components/ui";
import { cardStatus, youtubeId } from "@/lib/format";
import { getChampions, getClubsByIds, getCompArticles, getCompAuction, getHub, getTotwList } from "@/lib/hub";
import { getCompetitionTeamIds, getCurrentSeason, getLeaders, getSeasonTables, matchHref, type MatchRow } from "@/lib/queries";
import { SITE, jsonLd } from "@/lib/site";

type P = Promise<{ hub: string }>;
type SP = Promise<{ tab?: string; w?: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { hub } = await params;
  const c = await getHub(hub);
  if (!c) return { title: "Not found", robots: { index: false } };
  const description = c.intro?.slice(0, 160) || `Everything ${c.name}: live scores, fixtures, results, table, top scorers, Team of the Week and news.`;
  return {
    title: `${c.name} — live scores, table, fixtures & news`, description,
    alternates: { canonical: `/${hub}` },
    openGraph: { title: c.name, description, url: `/${hub}`, ...(c.cover_url ? { images: [{ url: c.cover_url }] } : {}) },
  };
}

export default function HubPage({ params, searchParams }: { params: P; searchParams: SP }) {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10"><Skeleton height={600} /></div>}>
        <Hub params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const TABS = [
  ["", "Overview"], ["fixtures", "Fixtures & results"], ["table", "Table"], ["stats", "Stats"], ["totw", "Team of the Week"], ["news", "News"],
] as const;

async function Hub({ params, searchParams }: { params: P; searchParams: SP }) {
  const [{ hub }, { tab = "", w }] = await Promise.all([params, searchParams]);
  await connection();
  const comp = await getHub(hub);
  if (!comp) notFound();
  const season = await getCurrentSeason(comp.slug);
  const color = comp.brand_color || "#111111";
  const base = `/${hub}`;

  const [tables, teamIds] = season ? await Promise.all([getSeasonTables(season.id), getCompetitionTeamIds(season.id)]) : [null, [] as number[]];
  const matches = tables?.matches ?? [];
  const live = matches.filter((m) => cardStatus(m.status) === "live");
  const done = matches.filter((m) => m.status === "finished");
  const upcoming = matches.filter((m) => cardStatus(m.status) === "upcoming" && m.status !== "postponed");
  const first = matches[0];
  const notStarted = matches.length > 0 && done.length === 0 && live.length === 0;
  const lastRound = done.reduce((r, m) => Math.max(r, m.round ?? 0), 0);
  const maxRound = matches.reduce((r, m) => Math.max(r, m.round ?? 0), 0);
  const finished = matches.length > 0 && upcoming.length === 0 && live.length === 0;
  const statusLine = live.length ? `${live.length} match${live.length > 1 ? "es" : ""} live now`
    : finished ? "Season complete"
    : notStarted ? "Season starts soon"
    : lastRound ? `Matchweek ${lastRound}${maxRound ? ` of ${maxRound}` : ""}` : season?.name ?? "";
  const hasTables = !!tables && tables.stages.some((st) => st.type !== "friendly");

  return (
    <>
      <LiveRefresh />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
        "@context": "https://schema.org", "@type": "SportsOrganization", name: comp.name, url: `${SITE.url}${base}`, sport: "Soccer", ...(comp.logo_url ? { logo: comp.logo_url } : {}),
      }) }} />

      {/* ---------- Branded hero ---------- */}
      <section className="relative overflow-hidden text-white" style={{ background: color }}>
        {comp.cover_url && (
          <div aria-hidden className="absolute inset-0 bg-cover bg-center opacity-40" style={{ backgroundImage: `url(${comp.cover_url})` }} />
        )}
        <div aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${color} 25%, transparent)` }} />
        <div className="relative mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
          <div className="flex items-center gap-4 md:gap-6">
            {comp.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={comp.logo_url} alt={`${comp.name} logo`} className="h-16 w-16 shrink-0 object-contain md:h-24 md:w-24" />
            )}
            <div className="min-w-0">
              <p className="flex items-center gap-2 label-caps">
                {live.length > 0 && <span className="h-2 w-2 animate-pulse rounded-full bg-white" />}
                <span className="opacity-90">{statusLine}</span>
                {season && <span className="opacity-60">· {season.name}</span>}
              </p>
              <h1 className="font-display text-[40px] font-bold uppercase leading-[0.95] md:text-[72px]">{comp.name}</h1>
            </div>
          </div>
          {comp.intro && <p className="mt-4 max-w-2xl text-white/85 md:text-lg">{comp.intro}</p>}
          {notStarted && first && new Date(first.kickoff_at) > new Date() && (
            <div className="mt-6 max-w-xl"><Countdown target={first.kickoff_at} title="Until kick-off" compact /></div>
          )}
        </div>
      </section>

      <div className="sticky top-16 z-20 border-b border-line bg-page/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 pt-2 md:px-6">
          <Tabs items={TABS.filter(([k]) => k !== "table" || hasTables).map(([k, label]) => ({ href: k ? `${base}?tab=${k}` : base, label: k === "table" && tables?.stages.some((s) => s.type === "groups") ? "Groups & knockout" : label, active: tab === k }))} />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-12 md:px-6">
        {!season ? <div className="mt-8"><Empty text="No active season yet." /></div> : (
          <>
            {tab === "" && <Overview comp={comp} seasonId={season.id} base={base} live={live} upcoming={upcoming} done={done} tables={tables!} hasTables={hasTables} teamIds={teamIds} color={color} />}
            {tab === "fixtures" && <div className="mt-6"><FixtureList matches={matches} groupBy="round" /></div>}
            {tab === "table" && hasTables && <div className="mt-6"><SeasonTables stages={tables!.stages} blocks={tables!.blocks} matches={matches} /></div>}
            {tab === "stats" && <StatsTab competitionId={comp.id} seasonId={season.id} />}
            {tab === "totw" && <TotwTab seasonId={season.id} base={base} week={w} color={comp.brand_color} />}
            {tab === "news" && <NewsTab comp={comp} />}
          </>
        )}
      </div>
    </>
  );
}

// ---------- Overview: everything at a glance ----------
async function Overview({ comp, seasonId, base, live, upcoming, done, tables, hasTables, teamIds, color }: {
  comp: NonNullable<Awaited<ReturnType<typeof getHub>>>; seasonId: number; base: string;
  live: MatchRow[]; upcoming: MatchRow[]; done: MatchRow[]; tables: Awaited<ReturnType<typeof getSeasonTables>>; hasTables: boolean; teamIds: number[]; color: string;
}) {
  const [goals, assists, cleans, totw, news, clubs, champs, auction] = await Promise.all([
    getLeaders("goals", 5, comp.id, seasonId), getLeaders("assists", 5, comp.id, seasonId), getLeaders("clean_sheets", 5, comp.id, seasonId),
    getTotwList(seasonId), getCompArticles(comp, 5), getClubsByIds(teamIds), getChampions(comp.id), getCompAuction(comp.id),
  ]);
  const nextRound = upcoming[0]?.round;
  const next = (nextRound != null ? upcoming.filter((m) => m.round === nextRound) : upcoming).slice(0, 8);
  const latest = [...done].sort((a, b) => b.kickoff_at.localeCompare(a.kickoff_at)).slice(0, 6);
  const highlights = [...done].filter((m) => youtubeId(m.highlights_url)).sort((a, b) => b.kickoff_at.localeCompare(a.kickoff_at)).slice(0, 4);
  const [top, ...restNews] = news;

  return (
    <>
      {auction && (
        <Link href={`/auction/${auction.slug}`} className="mt-6 flex items-center gap-3 rounded-lg px-4 py-3 text-white hover:opacity-95" style={{ background: color }}>
          <span className="label-caps">{auction.status === "live" ? "● Live now" : "Coming up"}</span>
          <span className="flex-1 font-display text-xl font-semibold uppercase">{auction.name}</span>
          <span className="label-caps">Follow live →</span>
        </Link>
      )}

      {live.length > 0 && (
        <Section title="Live now">
          <div className="grid gap-3 md:grid-cols-2">{live.map((m) => <MatchCard key={m.id} match={m} />)}</div>
        </Section>
      )}

      <div className="md:grid md:grid-cols-[1fr_380px] md:gap-10">
        <div>
          {next.length > 0 && (
            <Section title={nextRound ? `Matchweek ${nextRound}` : "Coming up"} link={{ href: `${base}?tab=fixtures`, label: "All fixtures" }}>
              <div className="grid gap-3 sm:grid-cols-2">{next.map((m) => <MatchCard key={m.id} match={m} />)}</div>
            </Section>
          )}
          {latest.length > 0 && (
            <Section title="Latest results" link={{ href: `${base}?tab=fixtures`, label: "All results" }}>
              <div className="grid gap-3 sm:grid-cols-2">{latest.map((m) => <MatchCard key={m.id} match={m} />)}</div>
            </Section>
          )}
          {top && (
            <Section title="News" link={{ href: `${base}?tab=news`, label: "More" }}>
              <NewsCardLarge article={top} headingSize="text-[26px] md:text-[32px]" />
              {restNews.length > 0 && <div className="mt-6 grid gap-5 sm:grid-cols-2">{restNews.map((a) => <NewsCardCompact key={a.id} article={a} />)}</div>}
            </Section>
          )}
          {highlights.length > 0 && (
            <Section title="Highlights">
              <div className="grid grid-cols-2 gap-3">
                {highlights.map((m) => (
                  <Link key={m.id} href={matchHref(m)} className="group block">
                    <span className="relative block aspect-video overflow-hidden rounded-lg bg-line bg-cover bg-center" style={{ backgroundImage: `url(https://i.ytimg.com/vi/${youtubeId(m.highlights_url)}/hqdefault.jpg)` }}>
                      <span className="absolute inset-0 grid place-items-center bg-black/25 text-3xl text-white transition group-hover:bg-black/10">▶</span>
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold">{m.home.name} {m.home_score}–{m.away_score} {m.away.name}</span>
                  </Link>
                ))}
              </div>
            </Section>
          )}
        </div>

        <aside>
          {hasTables && (
            <Section title="Table" link={{ href: `${base}?tab=table`, label: "Full table" }}>
              <SeasonTables stages={tables.stages} blocks={tables.blocks} matches={tables.matches} mode="compact" />
            </Section>
          )}
          <Section title="Top scorers" link={{ href: `${base}?tab=stats`, label: "All stats" }}><LeadersList rows={goals} compact /></Section>
          {assists.length > 0 && <Section title="Assists"><LeadersList rows={assists} compact /></Section>}
          {cleans.length > 0 && <Section title="Clean sheets"><LeadersList rows={cleans} compact /></Section>}
        </aside>
      </div>

      {totw[0] && (
        <Section title={`Team of the Week · ${totw[0].title}`} link={{ href: `${base}?tab=totw`, label: "All weeks" }}>
          <div className="mx-auto max-w-xl"><Pitch totw={totw[0]} color={comp.brand_color} /></div>
        </Section>
      )}

      {clubs.length > 0 && (
        <Section title="Clubs">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {clubs.map((c) => (
              <Link key={c.id} href={`/clubs/${c.slug}`} className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface p-3 text-center hover:border-ink-soft">
                <Crest url={c.crest_url} name={c.name} size={48} />
                <span className="text-xs font-semibold leading-tight">{c.name}</span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {champs.length > 0 && (
        <Section title="Roll of honour">
          <div className="divide-y divide-line rounded-lg border border-line bg-surface">
            {champs.map((s) => (
              <Link key={s.id} href={`/clubs/${s.champion.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-page">
                <span className="w-24 label-caps text-ink-soft">{s.name}</span>
                <Crest url={s.champion.crest_url} name={s.champion.name} size={24} />
                <span className="font-semibold">{s.champion.name}</span>
                <span className="ml-auto text-lg">🏆</span>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

async function StatsTab({ competitionId, seasonId }: { competitionId: number; seasonId: number }) {
  const [goals, assists, cleans, yellow] = await Promise.all([
    getLeaders("goals", 10, competitionId, seasonId), getLeaders("assists", 10, competitionId, seasonId),
    getLeaders("clean_sheets", 10, competitionId, seasonId), getLeaders("yellow", 10, competitionId, seasonId),
  ]);
  return (
    <div className="mt-6 grid gap-8 md:grid-cols-2">
      <div><p className="mb-2 label-caps text-ink-soft">Top scorers</p><LeadersList rows={goals} compact /></div>
      <div><p className="mb-2 label-caps text-ink-soft">Most assists</p><LeadersList rows={assists} compact /></div>
      <div><p className="mb-2 label-caps text-ink-soft">Clean sheets</p><LeadersList rows={cleans} compact /></div>
      <div><p className="mb-2 label-caps text-ink-soft">Yellow cards</p><LeadersList rows={yellow} compact /></div>
    </div>
  );
}

async function TotwTab({ seasonId, base, week, color }: { seasonId: number; base: string; week?: string; color?: string | null }) {
  const list = await getTotwList(seasonId);
  if (!list.length) return <div className="mt-6"><Empty text="Team of the Week appears after each matchweek." /></div>;
  const t = list.find((x) => String(x.id) === week) ?? list[0];
  return (
    <div className="mt-6 md:grid md:grid-cols-[1fr_280px] md:gap-10">
      <div>
        <h2 className="font-display text-3xl font-bold uppercase">{t.title} <span className="text-ink-soft">· {t.formation}</span></h2>
        {t.note && <p className="mt-2 text-ink-soft">{t.note}</p>}
        <div className="mt-4 max-w-xl"><Pitch totw={t} color={color} /></div>
        {t.star && (
          <p className="mt-4 rounded-lg border border-line bg-surface px-4 py-3">
            <span className="text-[#c99a00]">★</span> <span className="label-caps text-ink-soft">Player of the week</span>{" "}
            <Link href={`/players/${t.star.slug}`} className="font-display text-xl font-semibold hover:underline">{t.star.name}</Link>
          </p>
        )}
      </div>
      <aside className="mt-8 md:mt-0">
        <p className="mb-2 label-caps text-ink-soft">All weeks</p>
        <div className="divide-y divide-line rounded-lg border border-line bg-surface">
          {list.map((x) => (
            <Link key={x.id} href={`${base}?tab=totw&w=${x.id}`} scroll={false} className={`block px-4 py-2.5 ${x.id === t.id ? "font-semibold text-brand" : "hover:bg-page"}`}>{x.title}</Link>
          ))}
        </div>
      </aside>
    </div>
  );
}

async function NewsTab({ comp }: { comp: NonNullable<Awaited<ReturnType<typeof getHub>>> }) {
  const news = await getCompArticles(comp, 24);
  if (!news.length) return <div className="mt-6"><Empty text={`No ${comp.name} stories yet. In Admin → News, pick this competition on an article.`} /></div>;
  return <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{news.map((a) => <NewsCardCompact key={a.id} article={a} />)}</div>;
}
