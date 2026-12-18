import Link from "next/link";
import Crest from "@/components/Crest";
import KickoffCountdown from "@/components/KickoffCountdown";
import MatchClock from "@/components/MatchClock";
import { cardStatus, formatKickoff, type CardStatus } from "@/lib/format";
import QuickVote from "@/components/QuickVote";
import { matchHref, type MatchRow } from "@/lib/queries";

export function competitionLabel(m: MatchRow) {
  const c = m.season.competition;
  const where = m.round_name ?? m.grp?.name ?? (m.phase && m.phase.type !== "league" && m.phase.type !== "friendly" ? m.phase.name : null) ?? (m.round ? `Round ${m.round}` : null);
  return [c.short_name ?? c.name, where].filter(Boolean).join(" · ");
}

// The same card you designed in Figma: Upcoming / Live / Full time (+ Postponed)
export default function MatchCard({ match }: { match: MatchRow }) {
  const status = cardStatus(match.status);
  const pens = match.home_pens != null && match.away_pens != null;

  return (
    <div className={`overflow-hidden rounded-lg border bg-surface transition hover:border-ink-soft ${status === "live" ? "border-brand/40" : "border-line"}`}>
    <Link href={matchHref(match)} className="block p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate label-caps text-ink-soft">{competitionLabel(match)}</span>
        <StatusPill status={status} match={match} />
      </div>

      <div className="mt-3 space-y-3">
        <TeamRow name={match.home.name} crest={match.home.crest_url} score={match.home_score} pens={pens ? match.home_pens : null} status={status} />
        <TeamRow name={match.away.name} crest={match.away.crest_url} score={match.away_score} pens={pens ? match.away_pens : null} status={status} />
      </div>

      {status === "upcoming" && <KickoffCountdown kickoff={match.kickoff_at} />}
    </Link>
    {status === "upcoming" && <QuickVote matchId={match.id} home={match.home.name} away={match.away.name} />}
    </div>
  );
}

export function StatusPill({ status, match }: { status: CardStatus; match: Pick<MatchRow, "status" | "minute" | "kickoff_at" | "period" | "period_started_at" | "clock_offset"> }) {
  const base = "flex shrink-0 items-center gap-1.5 rounded px-2 py-0.5 label-caps";
  if (status === "live") {
    return (
      <span className={`${base} bg-brand text-white`}>
        <span className="size-1.5 animate-pulse rounded-full bg-white" />
        <MatchClock match={match} fallback={match.status === "halftime" ? "HT" : "Live"} />
      </span>
    );
  }
  if (status === "finished") return <span className={`${base} bg-ink text-white`}>Full time</span>;
  if (status === "postponed") return <span className={`${base} bg-line text-ink-soft`}>Postponed</span>;
  return <span className={`${base} bg-page text-ink`}>{formatKickoff(match.kickoff_at)}</span>;
}

function TeamRow({ name, crest, score, pens, status }: { name: string; crest: string | null; score: number; pens: number | null; status: CardStatus }) {
  const showScore = status === "live" || status === "finished";
  return (
    <div className="flex items-center gap-3">
      <Crest url={crest} name={name} />
      <span className="flex-1 truncate font-display text-xl font-semibold">{name}</span>
      {pens != null && <span className="text-sm text-ink-soft">({pens})</span>}
      <span className={`font-display text-[28px] font-semibold leading-none ${showScore ? "" : "text-ink-soft"}`}>
        {showScore ? score : "–"}
      </span>
    </div>
  );
}
