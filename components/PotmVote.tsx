"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDeviceId } from "@/lib/device";

export type Candidate = { id: number; name: string; number: number | null; club: string; reason: string };

// Player of the Match — fans vote after full time.
export default function PotmVote({ matchId, candidates, closesAt }: { matchId: number; candidates: Candidate[]; closesAt: string }) {
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [mine, setMine] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const device = getDeviceId();
    supabase
      .from("potm_votes")
      .select("player_id, device_id")
      .eq("match_id", matchId)
      .then(({ data }) => {
        const c: Record<number, number> = {};
        for (const row of data ?? []) {
          c[row.player_id] = (c[row.player_id] ?? 0) + 1;
          if (row.device_id === device) setMine(row.player_id);
        }
        setCounts(c);
      });
  }, [matchId]);

  const closed = now !== null && now > new Date(closesAt).getTime();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const pct = (id: number) => (total ? Math.round(((counts[id] ?? 0) / total) * 100) : 0);
  const showResults = mine !== null || closed;
  const leader = showResults ? [...candidates].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0))[0]?.id : null;
  const hoursLeft = now ? Math.max(0, Math.ceil((new Date(closesAt).getTime() - now) / 3600_000)) : null;

  async function submit() {
    if (!picked || mine || closed) return;
    const { error } = await supabase.from("potm_votes").insert({ match_id: matchId, player_id: picked, device_id: getDeviceId() });
    if (!error || error.code === "23505") {
      setMine(picked);
      if (!error) setCounts((c) => ({ ...c, [picked]: (c[picked] ?? 0) + 1 }));
    }
  }

  return (
    <div>
      <p className="mb-3 label-caps text-brand-dark">
        {closed ? `Voting closed · ${total} votes` : hoursLeft !== null ? `Vote closes in ${hoursLeft}h` : "\u00a0"}
      </p>
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        {candidates.map((c) => {
          const active = showResults ? c.id === leader && total > 0 : picked === c.id;
          return (
            <button
              key={c.id}
              onClick={() => !showResults && setPicked(c.id)}
              className={`flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left last:border-b-0 ${active ? "bg-brand-subtle" : "hover:bg-page"}`}
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-full font-display font-bold ${active ? "bg-brand text-white" : "bg-line"}`}>
                {c.number ?? "–"}
              </span>
              <span className="flex-1">
                <span className="block font-display text-xl font-semibold leading-6">{c.name}</span>
                <span className="block text-sm text-ink-soft">{c.club} · {c.reason}</span>
                {showResults && (
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-line">
                    <span className={`block h-full ${active ? "bg-brand" : "bg-draw"}`} style={{ width: `${pct(c.id)}%` }} />
                  </span>
                )}
              </span>
              {showResults && <span className={`font-display text-[28px] font-semibold ${active ? "text-brand-dark" : ""}`}>{pct(c.id)}%</span>}
            </button>
          );
        })}
      </div>
      {!showResults && (
        <button onClick={submit} disabled={!picked} className="mt-3 w-full rounded-lg bg-ink py-3 label-caps text-white disabled:opacity-40">
          Vote
        </button>
      )}
      <p className="mt-2 text-sm text-ink-soft">
        {mine ? "✓ Thanks for voting. " : ""}One vote per device. Winner announced on our socials.
      </p>
    </div>
  );
}
