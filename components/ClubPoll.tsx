"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDeviceId } from "@/lib/device";

type Opt = { id: number; name: string; number: number | null; photo_url: string | null };
const KEY = "t90-club-poll";

// "Best player this season?" — one vote per fan per club per season
export default function ClubPoll({ clubId, season, players, initial }: { clubId: number; season: string; players: Opt[]; initial: Record<number, number> }) {
  const [counts, setCounts] = useState(initial);
  const [mine, setMine] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const k = `${clubId}:${season}`;
  useEffect(() => { try { setMine(JSON.parse(localStorage.getItem(KEY) ?? "{}")[k] ?? null); } catch {} }, [k]);

  async function vote(id: number) {
    if (mine) return;
    const { error } = await supabase.from("club_poll_votes").insert({ club_id: clubId, season, player_id: id, device_id: getDeviceId() });
    if (error && error.code !== "23505") return;
    setMine(id);
    if (!error) setCounts((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
    try { const m = JSON.parse(localStorage.getItem(KEY) ?? "{}"); m[k] = id; localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const list = mine ? [...players].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0)) : players;
  const shown = showAll || mine ? list.slice(0, mine ? 8 : list.length) : list.slice(0, 8);

  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <p className="font-display text-xl font-bold uppercase">Best player this season?</p>
      <p className="mb-3 text-sm text-ink-soft">{mine ? `${total} vote${total === 1 ? "" : "s"} · thanks for voting` : "Tap a player to vote"}</p>
      <div className="space-y-1.5">
        {shown.map((p) => {
          const pct = total ? Math.round(((counts[p.id] ?? 0) / total) * 100) : 0;
          return (
            <button key={p.id} onClick={() => vote(p.id)} disabled={!!mine}
              className={`relative flex w-full items-center gap-2 overflow-hidden rounded-md border px-2.5 py-2 text-left text-sm transition disabled:cursor-default ${mine === p.id ? "border-brand" : "border-line hover:border-ink"}`}>
              {mine && <span className={`absolute inset-y-0 left-0 ${mine === p.id ? "bg-brand/20" : "bg-line/70"}`} style={{ width: `${pct}%` }} />}
              <span className="relative size-7 shrink-0 rounded-full bg-line bg-cover bg-top" style={p.photo_url ? { backgroundImage: `url(${p.photo_url})` } : undefined} />
              <span className="relative w-6 font-display font-semibold text-brand-dark">{p.number ?? ""}</span>
              <span className="relative flex-1 truncate font-medium">{p.name}</span>
              {mine && <span className="relative font-display font-semibold">{pct}%</span>}
            </button>
          );
        })}
      </div>
      {!mine && !showAll && list.length > 8 && <button onClick={() => setShowAll(true)} className="mt-2 text-sm text-ink-soft hover:text-ink">Show all {list.length} players</button>}
    </div>
  );
}
