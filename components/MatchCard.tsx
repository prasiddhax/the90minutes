type MatchStatus = "upcoming" | "live" | "finished";

type Team = {
  name: string;
  score: number | null;
};

type MatchCardProps = {
  competition: string;
  status: MatchStatus;
  kickoff: string; // e.g. "SAT 4:15 PM"
  minute?: number; // only used when live
  home: Team;
  away: Team;
};

export default function MatchCard({ competition, status, kickoff, minute, home, away }: MatchCardProps) {
  return (
    <article className="rounded-lg border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="font-display text-[13px] font-semibold uppercase tracking-wider text-ink-soft">
          {competition}
        </span>
        <StatusPill status={status} kickoff={kickoff} minute={minute} />
      </div>

      <div className="mt-3 space-y-3">
        <TeamRow team={home} status={status} />
        <TeamRow team={away} status={status} />
      </div>
    </article>
  );
}

function StatusPill({ status, kickoff, minute }: { status: MatchStatus; kickoff: string; minute?: number }) {
  const base = "flex items-center gap-1.5 rounded px-2 py-0.5 font-display text-[13px] font-semibold uppercase tracking-wider";

  if (status === "live") {
    return (
      <span className={`${base} bg-brand text-white`}>
        <span className="size-1.5 animate-pulse rounded-full bg-white" />
        {minute}&apos;
      </span>
    );
  }
  if (status === "finished") {
    return <span className={`${base} bg-ink text-white`}>Full time</span>;
  }
  return <span className={`${base} bg-page text-ink`}>{kickoff}</span>;
}

function TeamRow({ team, status }: { team: Team; status: MatchStatus }) {
  return (
    <div className="flex items-center gap-3">
      <span className="size-7 shrink-0 rounded-full bg-line" />
      <span className="flex-1 font-display text-xl font-semibold">{team.name}</span>
      <span className={`font-display text-[28px] font-semibold leading-none ${status === "upcoming" ? "text-ink-soft" : ""}`}>
        {status === "upcoming" ? "–" : team.score}
      </span>
    </div>
  );
}