"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDeviceId } from "@/lib/device";

type Choice = "home" | "draw" | "away";
const KEY = "t90-votes";

// Remembers this device's votes, so cards show results straight away after voting
export function rememberVote(matchId: number, choice: Choice) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    all[matchId] = choice;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}
function recalled(matchId: number): Choice | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}")[matchId] ?? null; } catch { return null; }
}

// One-tap "Who wins?" buttons on upcoming match cards
export default function QuickVote({ matchId, home, away }: { matchId: number; home: string; away: string }) {
  const [mine, setMine] = useState<Choice | null>(null);
  const [counts, setCounts] = useState<Record<Choice, number> | null>(null);

  async function loadCounts() {
    const { data } = await supabase.from("predictions").select("choice").eq("match_id", matchId);
    const c = { home: 0, draw: 0, away: 0 };
    for (const r of data ?? []) c[r.choice as Choice]++;
    setCounts(c);
  }

  useEffect(() => {
    const v = recalled(matchId);
    if (v) { setMine(v); loadCounts(); }
  }, [matchId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function vote(choice: Choice) {
    if (mine) return;
    setMine(choice);
    rememberVote(matchId, choice);
    await supabase.from("predictions").insert({ match_id: matchId, choice, device_id: getDeviceId() });
    loadCounts();
  }

  const total = counts ? counts.home + counts.draw + counts.away : 0;
  const pct = (c: Choice) => (counts && total ? Math.round((counts[c] / total) * 100) : 0);
  const short = (n: string) => n.replace(/ (FC|Club|United|Football Club)$/i, "");
  const options: [Choice, string][] = [["home", short(home)], ["draw", "Draw"], ["away", short(away)]];

  return (
    <div className="border-t border-line px-4 pb-3 pt-2.5">
      <p className="mb-1.5 label-caps text-ink-soft">{mine ? `Fans' prediction · ${total} votes` : "Who wins? Tap to vote"}</p>
      <div className="grid grid-cols-3 gap-1.5">
        {options.map(([key, label]) => (
          <button
            key={key}
            onClick={() => vote(key)}
            disabled={!!mine}
            className={`relative overflow-hidden rounded-md border px-1 py-1.5 text-center text-sm font-semibold transition ${
              mine === key ? "border-brand bg-brand-subtle" : "border-line bg-page hover:border-ink disabled:hover:border-line"
            }`}
          >
            {mine && <span className="absolute inset-y-0 left-0 bg-brand/15" style={{ width: `${pct(key)}%` }} />}
            <span className="relative block truncate">{label}</span>
            {mine && <span className="relative block font-display text-lg font-bold leading-none">{pct(key)}%</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
