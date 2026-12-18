import Link from "next/link";
import Crest from "@/components/Crest";
import MatchClock from "@/components/MatchClock";
import LiveRefresh from "@/components/LiveRefresh";
import { matchHref, type MatchRow } from "@/lib/queries";

// Red strip at the top of the homepage. Appears by itself whenever any match is live.
export default function LiveNow({ matches }: { matches: MatchRow[] }) {
  if (matches.length === 0) return <LiveRefresh />;

  return (
    <section className="bg-brand-dark text-white">
      <LiveRefresh />
      <div className="mx-auto flex max-w-6xl items-center gap-3 overflow-x-auto px-4 py-3 md:px-6">
        <span className="flex shrink-0 items-center gap-1.5 label-caps">
          <span className="size-2 animate-pulse rounded-full bg-white" /> Live now
        </span>
        {matches.map((m) => (
          <Link key={m.id} href={matchHref(m)} className="flex shrink-0 items-center gap-2 rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">
            <span className="label-caps opacity-80">{m.season.competition.short_name ?? m.season.competition.name}</span>
            <Crest url={m.home.crest_url} name={m.home.name} size={18} />
            <span className="font-display text-lg font-semibold">{m.home.name}</span>
            <span className="font-display text-xl font-bold">{m.home_score}–{m.away_score}</span>
            <span className="font-display text-lg font-semibold">{m.away.name}</span>
            <Crest url={m.away.crest_url} name={m.away.name} size={18} />
            <span className="rounded bg-white px-1.5 label-caps text-brand-dark">
              <MatchClock match={m} fallback={m.status === "halftime" ? "HT" : "Live"} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
