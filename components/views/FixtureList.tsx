import MatchCard from "@/components/MatchCard";
import { Empty } from "@/components/ui";
import { formatDay } from "@/lib/format";
import type { MatchRow } from "@/lib/queries";

// Matches grouped by round/stage, then by day
export default function FixtureList({ matches, groupBy = "round" }: { matches: MatchRow[]; groupBy?: "round" | "day" }) {
  if (matches.length === 0) return <Empty text="Nothing here yet — fixtures appear once they're announced." />;

  const groups = new Map<string, Map<string, MatchRow[]>>();
  for (const m of matches) {
    const g = groupBy === "day" ? "" : m.stage ?? (m.round ? `Round ${m.round}` : "Matches");
    const day = formatDay(m.kickoff_at);
    if (!groups.has(g)) groups.set(g, new Map());
    const days = groups.get(g)!;
    days.set(day, [...(days.get(day) ?? []), m]);
  }

  return (
    <div className="space-y-10">
      {[...groups.entries()].map(([group, days]) => (
        <section key={group || "all"}>
          {group && <h2 className="font-display text-[28px] font-semibold uppercase">{group}</h2>}
          {[...days.entries()].map(([day, list]) => (
            <div key={day} className="mt-4">
              <p className="mb-3 label-caps text-ink-soft">{day}</p>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {list.map((m) => <MatchCard key={m.id} match={m} />)}
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
