import type { StandingRow } from "@/lib/queries";

export default function StandingsTable({ rows, compact = false }: { rows: StandingRow[]; compact?: boolean }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-center text-sm text-ink-soft">
        The table fills in after the first results.
      </div>
    );
  }

  const cell = "w-7 text-center";

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex items-center gap-1 border-b border-line px-3 py-2 font-display text-[13px] font-semibold uppercase tracking-wider text-ink-soft">
        <span className="w-6">#</span>
        <span className="flex-1">Club</span>
        <span className={cell}>P</span>
        {!compact && <><span className={cell}>W</span><span className={cell}>D</span><span className={cell}>L</span></>}
        <span className={cell}>GD</span>
        <span className="w-8 text-center">Pts</span>
      </div>

      {rows.map((r, i) => {
        const pos = i + 1;
        const posColor = pos === 1 ? "text-win font-semibold" : pos > rows.length - 2 && rows.length >= 6 ? "text-brand font-semibold" : "";
        return (
          <div key={r.club_id} className="flex items-center gap-1 border-b border-line px-3 py-2.5 last:border-b-0">
            <span className={`w-6 ${posColor}`}>{pos}</span>
            <span className="mr-2 size-5 shrink-0 rounded-full bg-line" />
            <span className="flex-1 truncate font-semibold">{r.name}</span>
            <span className={`${cell} text-ink-soft`}>{r.played}</span>
            {!compact && (
              <>
                <span className={`${cell} text-ink-soft`}>{r.won}</span>
                <span className={`${cell} text-ink-soft`}>{r.drawn}</span>
                <span className={`${cell} text-ink-soft`}>{r.lost}</span>
              </>
            )}
            <span className={`${cell} text-ink-soft`}>{r.goal_diff > 0 ? `+${r.goal_diff}` : r.goal_diff}</span>
            <span className="w-8 text-center font-display text-xl font-semibold">{r.points}</span>
          </div>
        );
      })}
    </div>
  );
}