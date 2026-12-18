import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import MatchCard from "@/components/MatchCard";
import Countdown from "@/components/Countdown";
import StandingsTable from "@/components/StandingsTable";
import LiveNow from "@/components/LiveNow";
import Crest from "@/components/Crest";
import { NewsCardCompact, NewsCardLarge } from "@/components/NewsCard";
import { AdSlot, Empty, Section, Skeleton } from "@/components/ui";
import { getFeaturedCompetitions } from "@/lib/hub";
import { compHref, getCountdowns, getCurrentSeason, getFeaturedArticle, getHomepageSettings, getLatestArticles, getLeaders, getLiveMatches, getSeasonTables, getTodaysMatches, type MatchRow } from "@/lib/queries";

export default function Home() {
  return (
    <main>
      <Suspense fallback={null}>
        <LiveStrip />
      </Suspense>
      <Suspense fallback={null}>
        <SeasonCountdown />
      </Suspense>
      <Suspense fallback={null}>
        <FeaturedHubs />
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
          <Section title="Table" link={{ href: "/table", label: "All tables" }}>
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

// Countdowns you add in Admin → Countdowns (auction, season launch, draw…)
async function SeasonCountdown() {
  await connection();
  const events = await getCountdowns();
  if (events.length === 0) return null;

  return (
    <div className={`grid bg-ink ${events.length > 1 ? "md:grid-cols-2" : ""} ${events.length > 2 ? "lg:grid-cols-3" : ""}`}>
      {events.map((e) => (
        <Countdown
          key={e.id}
          target={e.starts_at}
          title={e.title}
          eyebrow={e.subtitle ?? undefined}
          link={e.link_url ? { href: e.link_url, label: e.link_label ?? "Find out more" } : undefined}
          image={e.image_url}
          liveHours={e.live_hours}
        />
      ))}
    </div>
  );
}

async function LiveStrip() {
  await connection();
  return <LiveNow matches={await getLiveMatches()} />;
}

// Grouped by competition: Nepal internationals first, then by competition order
async function TodaysMatches() {
  await connection();
  const matches = await getTodaysMatches();
  if (matches.length === 0) return <Empty title="No matches today" link={{ href: "/fixtures", label: "See fixtures" }} />;

  const groups = new Map<string, MatchRow[]>();
  for (const m of matches) {
    const key = m.season.competition.name;
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  const ordered = [...groups.entries()].sort(([, a], [, b]) => rank(a[0]) - rank(b[0]));

  return (
    <div className="space-y-5">
      {ordered.map(([name, list]) => (
        <div key={name}>
          {groups.size > 1 && <p className="mb-2 label-caps text-ink-soft">{name}</p>}
          <div className="grid gap-3 lg:grid-cols-2">
            {list.map((m) => <MatchCard key={m.id} match={m} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function rank(m: MatchRow) {
  return m.season.competition.type === "international" ? -1 : 0;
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

// The table chosen in Admin → Homepage (competition + which table/group)
async function MiniTable() {
  await connection();
  const settings = await getHomepageSettings();
  const season = await getCurrentSeason(settings.table.competition || undefined);
  if (!season) return null;
  const { blocks } = await getSeasonTables(season.id);
  const chosen = blocks.find((b) => b.title === settings.table.block) ?? blocks[0];
  if (!chosen) return <Empty text="The table fills in after the first results." />;
  return (
    <>
      <p className="-mt-1 mb-2 label-caps text-ink-soft">
        {season.competition.name}{chosen.title !== season.competition.name ? ` · ${chosen.title}` : ""} · {season.name}
      </p>
      <StandingsTable rows={chosen.rows} mode="compact" qualify={chosen.stage.qualify_count || 1} relegate={chosen.stage.relegate_count} />
      <a href={`/table?c=${season.competition.slug}`} className="mt-2 block text-right label-caps text-brand-dark">Full table →</a>
    </>
  );
}

// Top scorers chosen in Admin → Homepage (competition, this season or all-time)
async function TopScorers() {
  await connection();
  const { scorers } = await getHomepageSettings();
  const season = scorers.competition ? await getCurrentSeason(scorers.competition) : null;
  const allTime = scorers.scope === "alltime";
  const leaders = await getLeaders("goals", 5, season?.competition.id, allTime ? undefined : season?.id);
  const caption = `${season?.competition.name ?? "All competitions"} · ${allTime ? "All-time" : season?.name ?? "This season"}`;
  if (leaders.length === 0) return <Empty text="Goals will appear here after the first matches." />;
  return (
    <>
    <p className="-mt-1 mb-2 label-caps text-ink-soft">{caption}</p>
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
    </>
  );
}

// Competitions switched to "Featured" in Admin → Competitions
async function FeaturedHubs() {
  await connection();
  const list = await getFeaturedCompetitions();
  if (!list.length) return null;
  return (
    <div className="mx-auto mt-4 grid max-w-6xl gap-3 px-4 md:grid-cols-2 md:px-6">
      {list.slice(0, 2).map((c) => (
        <Link key={c.id} href={compHref(c)} className="group relative flex items-center gap-4 overflow-hidden rounded-xl px-5 py-4 text-white" style={{ background: c.brand_color || "#111111" }}>
          {c.cover_url && <span aria-hidden className="absolute inset-0 bg-cover bg-center opacity-30 transition group-hover:opacity-40" style={{ backgroundImage: `url(${c.cover_url})` }} />}
          {c.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.logo_url} alt="" className="relative h-12 w-12 object-contain" />
          )}
          <span className="relative flex-1">
            <span className="block label-caps opacity-80">Everything on</span>
            <span className="block font-display text-2xl font-bold uppercase leading-tight">{c.name}</span>
          </span>
          <span className="relative label-caps">Open →</span>
        </Link>
      ))}
    </div>
  );
}
