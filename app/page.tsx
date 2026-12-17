import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import MatchCard from "@/components/MatchCard";
import Countdown from "@/components/Countdown";
import StandingsTable from "@/components/StandingsTable";
import { getCurrentSeason, getFirstMatch, getLatestArticles, getStandings, getTodaysMatches } from "@/lib/queries";
import { cardStatus, formatKickoff } from "@/lib/format";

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

          <Section title="Latest news" link={{ href: "/news", label: "More" }}>
            <Suspense fallback={<Skeleton count={3} height={80} />}>
              <LatestNews />
            </Suspense>
          </Section>
        </div>

        <aside>
          <Section title="League table" link={{ href: "/table", label: "Full table" }}>
            <Suspense fallback={<Skeleton count={1} height={420} />}>
              <MiniTable />
            </Suspense>
          </Section>
        </aside>
      </div>
    </main>
  );
}

/* ---------- Sections that load data ---------- */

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

  if (matches.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-center">
        <p className="font-display text-xl font-semibold">No matches today</p>
        <Link href="/fixtures" className="mt-1 inline-block font-display text-[13px] font-semibold uppercase tracking-wider text-brand">
          See fixtures
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {matches.map((m) => (
        <MatchCard
          key={m.id}
          competition={`${m.season.competition.slug.toUpperCase()} · Round ${m.round}`}
          status={cardStatus(m.status)}
          kickoff={formatKickoff(m.kickoff_at)}
          minute={m.minute ?? undefined}
          home={{ name: m.home.name, score: m.home_score }}
          away={{ name: m.away.name, score: m.away_score }}
        />
      ))}
    </div>
  );
}

async function MiniTable() {
  await connection();
  const season = await getCurrentSeason();
  if (!season) return null;
  const rows = await getStandings(season.id);
  return <StandingsTable rows={rows} compact />;
}

async function LatestNews() {
  await connection();
  const articles = await getLatestArticles(4);

  if (articles.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-center text-sm text-ink-soft">
        First stories coming soon.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {articles.map((a) => (
        <Link key={a.id} href={`/news/${a.slug}`} className="flex gap-3">
          <div className="h-[78px] w-[104px] shrink-0 rounded-md bg-line bg-cover bg-center" style={a.cover_url ? { backgroundImage: `url(${a.cover_url})` } : undefined} />
          <div>
            <p className="font-display text-[13px] font-semibold uppercase tracking-wider text-brand-dark">{a.category}</p>
            <p className="font-display text-xl font-semibold leading-6">{a.title}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

/* ---------- Small layout helpers ---------- */

function Section({ title, link, children }: { title: string; link?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <section className="pt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-[28px] font-semibold uppercase">{title}</h2>
        {link && (
          <Link href={link.href} className="font-display text-[13px] font-semibold uppercase tracking-wider text-brand-dark">
            {link.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Skeleton({ count, height }: { count: number; height: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-lg bg-line" style={{ height }} />
      ))}
    </div>
  );
}