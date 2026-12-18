"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDeviceId } from "@/lib/device";
import { rememberVote } from "@/components/QuickVote";

type Choice = "home" | "draw" | "away";

// "Who wins?" — fans vote before kick-off, everyone sees the percentages.
export default function PredictionPoll({ matchId, home, away, closed }: { matchId: number; home: string; away: string; closed: boolean }) {
  const [counts, setCounts] = useState<Record<Choice, number>>({ home: 0, draw: 0, away: 0 });
  const [mine, setMine] = useState<Choice | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const device = getDeviceId();
    supabase
      .from("predictions")
      .select("choice, device_id")
      .eq("match_id", matchId)
      .then(({ data }) => {
        const c = { home: 0, draw: 0, away: 0 };
        for (const row of data ?? []) {
          c[row.choice as Choice]++;
          if (row.device_id === device) setMine(row.choice as Choice);
        }
        setCounts(c);
        setLoaded(true);
      });
  }, [matchId]);

  async function vote(choice: Choice) {
    if (mine || closed || busy) return;
    setBusy(true);
    const { error } = await supabase.from("predictions").insert({ match_id: matchId, choice, device_id: getDeviceId() });
    if (!error || error.code === "23505") {
      setMine(choice);
      rememberVote(matchId, choice);
      if (!error) setCounts((c) => ({ ...c, [choice]: c[choice] + 1 }));
    }
    setBusy(false);
  }

  const total = counts.home + counts.draw + counts.away;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const showResults = !!mine || closed;
  const options: [Choice, string][] = [["home", home], ["draw", "Draw"], ["away", away]];

  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <div className="grid grid-cols-3 gap-2">
        {options.map(([key, label]) => {
          const selected = mine === key;
          return (
            <button
              key={key}
              onClick={() => vote(key)}
              disabled={showResults || busy || !loaded}
              className={`rounded-lg px-2 py-3 text-center transition ${selected ? "bg-brand text-white" : "border border-line bg-page hover:border-ink disabled:hover:border-line"}`}
            >
              <p className="font-display text-[28px] font-bold leading-none">{showResults ? `${pct(counts[key])}%` : "?"}</p>
              <p className={`mt-1 truncate label-caps ${selected ? "" : "text-ink-soft"}`}>{label}</p>
            </button>
          );
        })}
      </div>

      {showResults && total > 0 && (
        <div className="mt-3 flex h-1.5 gap-1 overflow-hidden rounded-full">
          <span className="bg-brand" style={{ width: `${pct(counts.home)}%` }} />
          <span className="bg-draw" style={{ width: `${pct(counts.draw)}%` }} />
          <span className="bg-ink" style={{ width: `${pct(counts.away)}%` }} />
        </div>
      )}

      <p className="mt-3 text-sm text-ink-soft">
        {closed
          ? `Voting closed · ${total.toLocaleString()} votes`
          : mine
            ? `✓ You voted ${mine === "draw" ? "Draw" : mine === "home" ? home : away} · ${total.toLocaleString()} votes`
            : "Tap to predict. Voting closes at kick-off."}
      </p>
    </div>
  );
}
