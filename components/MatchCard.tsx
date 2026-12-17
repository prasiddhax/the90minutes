import Link from "next/link";
import Crest from "@/components/Crest";
import KickoffCountdown from "@/components/KickoffCountdown";
import { cardStatus, formatKickoff, type CardStatus } from "@/lib/format";
import type { MatchRow } from "@/lib/queries";

// The same card you designed in Figma: Upcoming / Live / Full time (+ Postponed)
export default function MatchCard({ match }: { match: MatchRow }) {
  const status = cardStatus(match.status);
  const label = `${match.season.competition.slug.toUpperCase()}${match.round ? ` · Round ${match.round}` : ""}`;

  return (
    <Link href={`/match/${match.id}`} className="block rounded-lg border border-line bg-surface p-4 transition hover:border-ink-soft">
      <div className="flex items-center justify-between">
        <span className="label-caps text-ink-soft">{label}</span>
        <StatusPill status={status} match={match} />
      </div>

      <div className="mt-3 space-y-3">
        <TeamRow name={match.home.name} crest={match.home.crest_url} score={match.home_score} status={status} />
        <TeamRow name={match.away.name} crest={match.away.crest_url} score={match.away_score} status={status} />
      </div>

      {status === "upcoming" && <KickoffCountdown kickoff={match.kickoff_at} />}
    </Link>
  );
}

export function StatusPill({ status, match }: { status: CardStatus; match: Pick<MatchRow, "status" | "minute" | "kickoff_at"> }) {
  const base = "flex items-center gap-1.5 rounded px-2 py-0.5 label-caps";
  if (status === "live") {
    return (
      <span className={`${base} bg-brand text-white`}>
        <span className="size-1.5 animate-pulse rounded-full bg-white" />
        {match.status === "halftime" ? "HT" : match.minute ? `${match.minute}'` : "Live"}
      </span>
    );
  }
  if (status === "finished") return <span className={`${base} bg-ink text-white`}>Full time</span>;
  if (status === "postponed") return <span className={`${base} bg-line text-ink-soft`}>Postponed</span>;
  return <span className={`${base} bg-page text-ink`}>{formatKickoff(match.kickoff_at)}</span>;
}

function TeamRow({ name, crest, score, status }: { name: string; crest: string | null; score: number; status: CardStatus }) {
  const showScore = status === "live" || status === "finished";
  return (
    <div className="flex items-center gap-3">
      <Crest url={crest} name={name} />
      <span className="flex-1 font-display text-xl font-semibold">{name}</span>
      <span className={`font-display text-[28px] font-semibold leading-none ${showScore ? "" : "text-ink-soft"}`}>
        {showScore ? score : "–"}
      </span>
    </div>
  );
}
