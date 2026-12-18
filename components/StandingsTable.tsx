import Link from "next/link";
import Crest from "@/components/Crest";
import type { StandingRow } from "@/lib/queries";

type Mode = "full" | "compact" | "form";

export default function StandingsTable({ rows, mode = "full", form, highlightClubId, qualify = 1, relegate = 2 }: {
  rows: StandingRow[];
  qualify?: number;   // top N shown green
  relegate?: number;  // bottom N shown red
  mode?: Mode;
  form?: Map<number, string[]>;
  highlightClubId?: number;
}) {
  if (rows.length === 0) {
    return <div className="rounded-lg border border-dashed border-line bg-surface p-6 text-center text-sm text-ink-soft">The table fills in after the first results.</div>;
  }

  const cell = "w-7 text-center md:w-10";
  const anyPlayed = rows.some((r) => r.played > 0);

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="flex items-center gap-1 border-b border-line px-3 py-2 label-caps text-ink-soft md:px-5">
        <span className="w-6">#</span>
        <span className="flex-1">Club</span>
        {mode === "form" ? (
          <span>Last 5 →</span>
        ) : (
          <>
            <span className={cell}>P</span>
            {mode === "full" && <><span className={cell}>W</span><span className={cell}>D</span><span className={cell}>L</span></>}
            <span className={cell}>GD</span>
            <span className="w-8 text-center">Pts</span>
          </>
        )}
      </div>

      {rows.map((r, i) => {
        const pos = i + 1;
        const zone = !anyPlayed ? "" : pos <= qualify ? "font-semibold text-win" : relegate && pos > rows.length - relegate && rows.length > relegate + qualify ? "font-semibold text-brand-dark" : "";
        const results = form?.get(r.club_id) ?? [];
        return (
          <Link
            key={r.club_id}
            href={`/clubs/${r.slug}`}
            className={`flex items-center gap-1 border-b border-line px-3 py-2.5 last:border-b-0 hover:bg-page md:px-5 ${r.club_id === highlightClubId ? "bg-brand-subtle" : ""} ${anyPlayed && qualify && pos === qualify && rows.length > qualify ? "border-b-2 border-b-win/60" : ""}`}
          >
            <span className={`w-6 ${zone}`}>{pos}</span>
            <span className="mr-2"><Crest url={r.crest_url} name={r.name} size={20} /></span>
            <span className="flex-1 truncate font-semibold">{r.name}</span>
            {mode === "form" ? (
              <span className="flex gap-1">
                {results.length === 0 && <span className="text-sm text-ink-soft">—</span>}
                {results.map((x, k) => (
                  <span key={k} className={`grid size-5 place-items-center rounded-[3px] label-caps text-white ${x === "W" ? "bg-win" : x === "D" ? "bg-draw" : "bg-brand"}`}>{x}</span>
                ))}
              </span>
            ) : (
              <>
                <span className={`${cell} text-ink-soft`}>{r.played}</span>
                {mode === "full" && (
                  <>
                    <span className={`${cell} text-ink-soft`}>{r.won}</span>
                    <span className={`${cell} text-ink-soft`}>{r.drawn}</span>
                    <span className={`${cell} text-ink-soft`}>{r.lost}</span>
                  </>
                )}
                <span className={`${cell} text-ink-soft`}>{r.goal_diff > 0 ? `+${r.goal_diff}` : r.goal_diff}</span>
                <span className="w-8 text-center font-display text-xl font-semibold">{r.points}</span>
              </>
            )}
          </Link>
        );
      })}
    </div>
  );
}
