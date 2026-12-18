import Link from "next/link";
import Crest from "@/components/Crest";
import { matchHref, type MatchRow } from "@/lib/queries";
import { formatKickoff } from "@/lib/format";

// Knockout bracket: columns of rounds (Quarter-final → Semi-final → Final), filled in as results come in
export default function Bracket({ matches }: { matches: MatchRow[] }) {
  if (matches.length === 0) {
    return <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-center text-sm text-ink-soft">The knockout draw will appear here once the matches are added.</div>;
  }

  const order = ["Round of 32", "Round of 16", "Quarter-final", "Semi-final", "Third place", "Final"];
  const rounds = new Map<string, MatchRow[]>();
  for (const m of matches) {
    const r = m.round_name ?? (m.round ? `Round ${m.round}` : "Knockout");
    rounds.set(r, [...(rounds.get(r) ?? []), m]);
  }
  const cols = [...rounds.entries()].sort(([a], [b]) => idx(a) - idx(b));
  function idx(name: string) {
    const i = order.findIndex((o) => name.toLowerCase().startsWith(o.toLowerCase()));
    return i === -1 ? -1 : i;
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2">
      <div className="flex min-w-max gap-4">
        {cols.map(([round, list]) => (
          <div key={round} className="flex w-64 flex-col">
            <p className="mb-2 label-caps text-ink-soft">{round}</p>
            <div className="flex flex-1 flex-col justify-around gap-3">
              {list.map((m) => <Tie key={m.id} m={m} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Tie({ m }: { m: MatchRow }) {
  const done = m.status === "finished";
  const live = m.status === "live" || m.status === "halftime";
  const pens = m.home_pens != null && m.away_pens != null;
  const homeWon = done && (m.home_score > m.away_score || (m.home_score === m.away_score && pens && m.home_pens! > m.away_pens!));
  const awayWon = done && !homeWon && (m.away_score > m.home_score || pens);
  return (
    <Link href={matchHref(m)} className={`block rounded-lg border bg-surface text-sm hover:border-ink-soft ${live ? "border-brand/50" : "border-line"}`}>
      {[[m.home, m.home_score, m.home_pens, homeWon], [m.away, m.away_score, m.away_pens, awayWon]].map(([team, score, p, won], i) => {
        const t = team as MatchRow["home"];
        return (
          <div key={i} className={`flex items-center gap-2 px-3 py-2 ${i ? "border-t border-line" : ""} ${won ? "font-semibold" : done ? "text-ink-soft" : ""}`}>
            <Crest url={t.crest_url} name={t.name} size={18} />
            <span className="flex-1 truncate">{t.name}</span>
            {pens && <span className="text-xs text-ink-soft">({p as number})</span>}
            <span className="font-display text-lg font-semibold">{done || live ? (score as number) : ""}</span>
          </div>
        );
      })}
      {!done && !live && <p className="border-t border-line px-3 py-1 text-xs text-ink-soft">{formatKickoff(m.kickoff_at)}</p>}
      {live && <p className="border-t border-line px-3 py-1 label-caps text-brand-dark">Live</p>}
    </Link>
  );
}
