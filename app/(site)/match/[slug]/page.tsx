import { Suspense } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { jsonLd } from "@/lib/site";
import Crest from "@/components/Crest";
import Countdown from "@/components/Countdown";
import LiveRefresh from "@/components/LiveRefresh";
import PredictionPoll from "@/components/PredictionPoll";
import PotmVote, { type Candidate } from "@/components/PotmVote";
import YouTube from "@/components/YouTube";
import { StatusPill } from "@/components/MatchCard";
import { Empty, Section, Skeleton } from "@/components/ui";
import { getHeadToHead, getMatchByKey, getMatchEvents, getShootout, matchHref, type EventRow, type Kick, type MatchRow } from "@/lib/queries";
import { cardStatus, EVENT_LABEL, formatDay, formatKickoff, formatMonth } from "@/lib/format";
import { addedFor } from "@/lib/clock";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const m = await getMatchByKey(slug);
  if (!m) return { title: "Match not found", robots: { index: false } };
  const played = m.status === "finished" || m.status === "live" || m.status === "halftime";
  const title = played
    ? `${m.home.name} ${m.home_score}–${m.away_score} ${m.away.name}`
    : `${m.home.name} vs ${m.away.name}`;
  const description = `${title} · ${m.season.competition.name}${m.round ? ` round ${m.round}` : ""} · ${formatDay(m.kickoff_at)}. Live score, goals, timeline and stats.`;
  return { title: `${title} — ${m.season.competition.short_name ?? m.season.competition.name}`, description, alternates: { canonical: matchHref(m) }, openGraph: { title, description, url: matchHref(m) } };
}

export default function MatchPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main>
      <Suspense fallback={<div className="h-[320px] animate-pulse bg-ink" />}>
        <MatchCentre params={params} />
      </Suspense>
    </main>
  );
}

async function MatchCentre({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const match = await getMatchByKey(slug);
  if (!match) notFound();
  // Old links like /match/3 move to the readable address
  if (/^\d+$/.test(slug) && match.slug) permanentRedirect(`/match/${match.slug}`);
  const matchId = match.id;

  const status = cardStatus(match.status);
  const [events, kicks] = await Promise.all([getMatchEvents(matchId), getShootout(matchId)]);
  const goals = events.filter((e) => e.type === "goal" || e.type === "penalty" || e.type === "own_goal");

  return (
    <>
      <LiveRefresh matchId={matchId} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "SportsEvent", sport: "Soccer",
        name: `${match.home.name} vs ${match.away.name}`, startDate: match.kickoff_at,
        eventStatus: match.status === "postponed" ? "https://schema.org/EventPostponed" : "https://schema.org/EventScheduled",
        location: { "@type": "Place", name: match.venue ?? "Nepal", address: "Nepal" },
        homeTeam: { "@type": "SportsTeam", name: match.home.name }, awayTeam: { "@type": "SportsTeam", name: match.away.name },
        superEvent: { "@type": "SportsEvent", name: match.season.competition.name },
        organizer: { "@type": "Organization", name: match.season.competition.name },
      })} />

      {/* ---------- Score hero ---------- */}
      <section className="bg-ink px-4 py-8 text-white">
        <div className="mx-auto max-w-3xl">
          <p className="text-center label-caps opacity-80">
            {match.season.competition.name}
            {match.phase && match.phase.type !== "league" && match.phase.type !== "friendly" ? ` · ${match.phase.name}` : ""}
            {match.grp ? ` · ${match.grp.name}` : ""}
            {match.round_name ? ` · ${match.round_name}` : match.round && !match.grp ? ` · Round ${match.round}` : ""}
            {match.venue ? ` · ${match.venue}` : ""}
          </p>

          <div className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <TeamBlock club={match.home} />
            <div className="flex flex-col items-center gap-2">
              <p className="font-display text-[56px] font-bold leading-none md:text-[88px]">
                {status === "live" || status === "finished" ? `${match.home_score} – ${match.away_score}` : formatKickoff(match.kickoff_at).split(" ").slice(1).join(" ")}
              </p>
              {status === "upcoming" ? (
                <span className="rounded bg-white/10 px-2 py-0.5 label-caps">{formatDay(match.kickoff_at)}</span>
              ) : (
                <StatusPill status={status} match={match} />
              )}
            </div>
            <TeamBlock club={match.away} />
          </div>

          {addedFor(match) ? (
            <p className="mt-3 text-center label-caps text-brand">+{addedFor(match)} min added</p>
          ) : null}

          {match.home_pens != null && match.away_pens != null && (
            <p className="mt-3 text-center font-display text-xl font-semibold">
              {match.home_pens > match.away_pens ? match.home.name : match.away.name} win {Math.max(match.home_pens, match.away_pens)}–{Math.min(match.home_pens, match.away_pens)} on penalties
            </p>
          )}
          {kicks.length > 0 && <Shootout kicks={kicks} match={match} />}

          {goals.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-6 text-sm opacity-80">
              <ScorerList events={goals} clubId={match.home_club_id} />
              <ScorerList events={goals} clubId={match.away_club_id} alignRight />
            </div>
          )}

          {status === "upcoming" && (
            <div className="mt-6">
              <Countdown target={match.kickoff_at} title="Until kick-off" compact />
            </div>
          )}

          {((match.stream_url && (status === "live" || status === "upcoming")) || (match.ticket_url && status === "upcoming")) && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {match.stream_url && (status === "live" || status === "upcoming") && (
                <a href={match.stream_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md bg-brand px-5 py-3 font-display text-lg font-semibold uppercase tracking-wide text-white transition hover:brightness-110">
                  <span aria-hidden>▶</span> {status === "live" ? "Watch live now" : "Watch live"}
                </a>
              )}
              {match.ticket_url && status === "upcoming" && (
                <a href={match.ticket_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md border border-white/40 px-5 py-3 font-display text-lg font-semibold uppercase tracking-wide text-white transition hover:bg-white hover:text-ink">
                  <span aria-hidden>🎟</span> Book your tickets
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:grid md:grid-cols-[1fr_400px] md:gap-10 md:px-6">
        <div>
          {match.highlights_url && (
            <Section title="Highlights">
              <YouTube url={match.highlights_url} title={`${match.home.name} v ${match.away.name} highlights`} />
            </Section>
          )}

          <Section title="Timeline">
            {events.length === 0 ? (
              <Empty text={status === "upcoming" ? "Live updates start at kick-off." : "No events recorded."} />
            ) : (
              <Timeline events={events} match={match} />
            )}
          </Section>
        </div>

        <aside>
          {status === "finished" && <PotmSection match={match} events={events} />}

          {status !== "postponed" && (
            <Section title="Who wins?">
              <PredictionPoll matchId={match.id} home={match.home.name} away={match.away.name} closed={status !== "upcoming"} />
            </Section>
          )}

          <Section title="Head-to-head" link={{ href: "/fixtures", label: "Last 5" }}>
            <Suspense fallback={<Skeleton height={240} />}>
              <HeadToHead match={match} />
            </Suspense>
          </Section>
        </aside>
      </div>
    </>
  );
}

function TeamBlock({ club }: { club: MatchRow["home"] }) {
  return (
    <Link href={`/clubs/${club.slug}`} className="flex flex-col items-center gap-2 text-center hover:opacity-80">
      <Crest url={club.crest_url} name={club.name} size={64} />
      <span className="font-display text-lg font-semibold leading-tight md:text-2xl">{club.name}</span>
    </Link>
  );
}

function ScorerList({ events, clubId, alignRight = false }: { events: EventRow[]; clubId: number; alignRight?: boolean }) {
  const mine = events.filter((e) => e.club_id === clubId).sort((a, b) => a.minute - b.minute);
  return (
    <div className={alignRight ? "text-right" : ""}>
      {mine.map((e) => (
        <p key={e.id}>
          {e.player?.name ?? "Goal"} {e.minute}{e.extra_minute ? `+${e.extra_minute}` : ""}&apos;{e.type === "penalty" ? " (pen)" : e.type === "own_goal" ? " (og)" : ""}
        </p>
      ))}
    </div>
  );
}

function EventIcon({ type }: { type: EventRow["type"] }) {
  if (type === "yellow") return <span className="mt-1 block h-3.5 w-2.5 rounded-[2px] bg-[#E8A317]" />;
  if (type === "red") return <span className="mt-1 block h-3.5 w-2.5 rounded-[2px] bg-brand" />;
  if (type === "sub") return <span className="mt-1 block size-3.5 rounded-[3px] bg-line" />;
  return <span className="mt-1 block size-3.5 rounded-full bg-brand" />;
}

function Timeline({ events, match }: { events: EventRow[]; match: MatchRow }) {
  const clubName = (id: number | null) => (id === match.home_club_id ? match.home.name : id === match.away_club_id ? match.away.name : "");
  return (
    <div className="rounded-lg border border-line bg-surface px-4">
      {events.map((e) => {
        const isGoal = e.type === "goal" || e.type === "penalty" || e.type === "own_goal";
        return (
          <div key={e.id} className="flex gap-3 border-b border-line py-3 last:border-b-0">
            <span className={`w-14 shrink-0 font-display text-xl font-semibold ${isGoal ? "text-brand-dark" : "text-ink-soft"}`}>{e.minute}{e.extra_minute ? `+${e.extra_minute}` : ""}&apos;</span>
            <span className="flex w-3.5 shrink-0 justify-center"><EventIcon type={e.type} /></span>
            <div className="flex-1">
              <p className="font-display text-xl font-semibold leading-6">
                {isGoal ? `${EVENT_LABEL[e.type]} — ${clubName(e.club_id)}` : `${EVENT_LABEL[e.type]}${clubName(e.club_id) ? ` — ${clubName(e.club_id)}` : ""}`}
              </p>
              <p className="text-sm text-ink-soft">
                {[
                  e.player ? (e.player.number ? `#${e.player.number} ${e.player.name}` : e.player.name) : null,
                  e.assist ? `${e.type === "sub" ? "off" : "assist"}: ${e.assist.name}` : null,
                  e.description,
                ].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Candidates = players who scored, assisted (or saved the day) in this match
function PotmSection({ match, events }: { match: MatchRow; events: EventRow[] }) {
  const map = new Map<number, Candidate & { score: number }>();
  const add = (p: EventRow["player"], clubId: number | null, what: "goal" | "assist") => {
    if (!p) return;
    const club = clubId === match.home_club_id ? match.home.name : clubId === match.away_club_id ? match.away.name : "";
    const cur = map.get(p.id) ?? { id: p.id, name: p.name, number: p.number, club, reason: "", score: 0, goals: 0, assists: 0 } as Candidate & { score: number; goals?: number; assists?: number };
    const c = cur as Candidate & { score: number; goals: number; assists: number };
    if (what === "goal") c.goals++; else c.assists++;
    c.score = c.goals * 2 + c.assists;
    c.reason = [c.goals ? `${c.goals} goal${c.goals > 1 ? "s" : ""}` : "", c.assists ? `${c.assists} assist${c.assists > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ");
    map.set(p.id, c);
  };
  for (const e of events) {
    if (e.type === "goal" || e.type === "penalty") {
      add(e.player, e.club_id, "goal");
      add(e.assist, e.club_id, "assist");
    }
  }
  const candidates = [...map.values()].sort((a, b) => b.score - a.score).slice(0, 5);
  if (candidates.length < 2) return null;

  const closesAt = new Date(new Date(match.kickoff_at).getTime() + 26 * 3600_000).toISOString();
  return (
    <Section title="Player of the Match">
      <PotmVote matchId={match.id} candidates={candidates} closesAt={closesAt} />
    </Section>
  );
}

async function HeadToHead({ match }: { match: MatchRow }) {
  const list = await getHeadToHead(match.home_club_id, match.away_club_id, match.id);
  if (list.length === 0) return <Empty text="First meeting between these clubs on record." />;

  let homeWins = 0, draws = 0, awayWins = 0;
  for (const m of list) {
    const homeGoals = m.home_club_id === match.home_club_id ? m.home_score : m.away_score;
    const awayGoals = m.home_club_id === match.home_club_id ? m.away_score : m.home_score;
    if (homeGoals > awayGoals) homeWins++; else if (homeGoals < awayGoals) awayWins++; else draws++;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="grid grid-cols-3 border-b border-line py-4 text-center">
        {[[homeWins, `${match.home.name.split(" ")[0]} wins`], [draws, "Draws"], [awayWins, `${match.away.name.split(" ")[0]} wins`]].map(([n, l]) => (
          <div key={String(l)}>
            <p className="font-display text-[40px] font-bold leading-none">{n}</p>
            <p className="label-caps text-ink-soft">{l}</p>
          </div>
        ))}
      </div>
      {list.map((m) => (
        <Link key={m.id} href={matchHref(m)} className="block border-b border-line px-4 py-2.5 last:border-b-0 hover:bg-page">
          <p className="text-xs text-ink-soft">{formatMonth(m.kickoff_at)} · {m.season.competition.name}</p>
          <div className="flex items-center gap-2">
            <span className="flex-1 truncate">{m.home.name}</span>
            <span className="font-display text-xl font-semibold">{m.home_score} – {m.away_score}</span>
            <span className="flex-1 truncate text-right">{m.away.name}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

// Penalty shootout, kick by kick: ● scored ○ missed
function Shootout({ kicks, match }: { kicks: Kick[]; match: MatchRow }) {
  const side = (clubId: number) => kicks.filter((k) => k.club_id === clubId);
  return (
    <div className="mx-auto mt-4 max-w-md rounded-lg bg-white/5 p-4">
      <p className="mb-3 text-center label-caps opacity-70">Penalty shootout</p>
      <div className="grid grid-cols-2 gap-6 text-sm">
        {[match.home, match.away].map((team, i) => (
          <div key={team.id} className={i ? "text-right" : ""}>
            <div className={`mb-2 flex gap-1.5 ${i ? "justify-end" : ""}`}>
              {side(team.id).map((k) => (
                <span key={k.id} title={k.scored ? "Scored" : "Missed"} className={`size-3.5 rounded-full ${k.scored ? "bg-win" : "border-2 border-brand"}`} />
              ))}
            </div>
            {side(team.id).map((k) => (
              <p key={k.id} className={k.scored ? "" : "opacity-60 line-through"}>{k.player?.name ?? k.player_name ?? "Penalty"} {k.scored ? "✓" : "✗"}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
