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
import { getCountdowns, getCurrentSeason, getFeaturedArticle, getFirstMatch, getLatestArticles, getLeaders, getLiveMatches, getSeasonTables, getTodaysMatches, type MatchRow } from "@/lib/queries";
import { formatKickoff } from "@/lib/format";

export default function Home() {
  return (
    <main>
      <Suspense fallback={null}>
        <LiveStrip />
      </Suspense>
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
          <Section title="League table" link={{ href: "/table", label: "All tables" }}>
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

// Season start + any event countdowns you add in Admin → Countdowns
async function SeasonCountdown() {
  await connection();
  const [season, events] = await Promise.all([getCurrentSeason(), getCountdowns()]);
  const items: { key: string; target: string; title: string; eyebrow?: string; note?: string; link?: { href: string; label: string }; image?: string | null; liveHours?: number }[] = [];

  if (season?.starts_at && new Date(season.starts_at).getTime() > Date.now()) {
    const first = await getFirstMatch(season.id);
    items.push({
      key: "season", target: season.starts_at, eyebrow: `${season.competition.name} ${season.name}`, title: "Season kicks off in",
      note: first ? `First match: ${first.home.name} vs ${first.away.name} · ${formatKickoff(first.kickoff_at)}` : undefined,
      link: { href: "/fixtures", label: "See fixtures" },
    });
  }
  for (const e of events) {
    items.push({ key: `e${e.id}`, target: e.starts_at, eyebrow: e.subtitle ?? undefined, title: e.title, link: e.link_url ? { href: e.link_url, label: e.link_label ?? "Find out more" } : undefined, image: e.image_url, liveHours: e.live_hours });
  }
  items.sort((a, b) => a.target.localeCompare(b.target));
  if (items.length === 0) return null;

  return (
    <div className={`grid bg-ink ${items.length > 1 ? "md:grid-cols-2" : ""} ${items.length > 2 ? "lg:grid-cols-3" : ""}`}>
      {items.slice(0, 3).map((it) => (
        <Countdown key={it.key} target={it.target} title={it.title} eyebrow={it.eyebrow} note={it.note} link={it.link} image={it.image} liveHours={it.liveHours} />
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

async function MiniTable() {
  await connection();
  const season = await getCurrentSeason();
  if (!season) return null;
  const { blocks } = await getSeasonTables(season.id);
  const first = blocks[0];
  if (!first) return <Empty text="The table fills in after the first results." />;
  return (
    <>
      <p className="-mt-1 mb-2 label-caps text-ink-soft">{season.competition.name} · {first.title !== season.competition.name ? `${first.title} · ` : ""}{season.name}</p>
      <StandingsTable rows={first.rows} mode="compact" qualify={first.stage.qualify_count || 1} relegate={first.stage.relegate_count} />
    </>
  );
}

async function TopScorers() {
  await connection();
  const season = await getCurrentSeason();
  const leaders = await getLeaders("goals", 5, season?.competition.id, season?.id);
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
