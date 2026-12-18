"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDeviceId } from "@/lib/device";
import Crest from "@/components/Crest";
import type { ClubRef } from "@/lib/queries";

const KEY = "t90-auction-votes";
const mineFor = (lot: number): number | null => {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>)[lot] ?? null; } catch { return null; }
};
const remember = (lot: number, club: number) => {
  try { const m = JSON.parse(localStorage.getItem(KEY) ?? "{}"); m[lot] = club; localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
};

// "Who will buy him?" — one tap, then everyone sees the split
export default function WhoBuys({ lotId, clubs, initial, open, dark = false }: {
  lotId: number; clubs: ClubRef[]; initial: Record<number, number>; open: boolean; dark?: boolean;
}) {
  const [counts, setCounts] = useState(initial);
  const [mine, setMine] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setMine(mineFor(lotId)), [lotId]);
  useEffect(() => setCounts(initial), [initial]);

  async function vote(clubId: number) {
    if (mine || !open || busy) return;
    setBusy(true);
    const { error } = await supabase.from("auction_votes").insert({ lot_id: lotId, club_id: clubId, device_id: getDeviceId() });
    if (!error || error.code === "23505") {
      setMine(clubId);
      remember(lotId, clubId);
      if (!error) setCounts((c) => ({ ...c, [clubId]: (c[clubId] ?? 0) + 1 }));
    }
    setBusy(false);
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const show = !!mine || !open;
  const sorted = show ? [...clubs].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0)) : clubs;
  const base = dark ? "border-white/20 hover:border-white" : "border-line hover:border-ink";

  return (
    <div>
      <p className={`mb-2 label-caps ${dark ? "opacity-70" : "text-ink-soft"}`}>
        Who will buy him? {show && total > 0 ? `· ${total} vote${total === 1 ? "" : "s"}` : open ? "· tap to vote" : ""}
      </p>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {sorted.map((c) => {
          const pct = total ? Math.round(((counts[c.id] ?? 0) / total) * 100) : 0;
          return (
            <button key={c.id} onClick={() => vote(c.id)} disabled={show || busy}
              className={`relative flex items-center gap-2 overflow-hidden rounded-md border px-2.5 py-2 text-left text-sm transition ${mine === c.id ? "border-brand" : base} disabled:cursor-default`}>
              {show && <span className={`absolute inset-y-0 left-0 ${mine === c.id ? "bg-brand/25" : dark ? "bg-white/10" : "bg-line/70"}`} style={{ width: `${pct}%` }} />}
              <span className="relative"><Crest url={c.crest_url} name={c.name} size={18} /></span>
              <span className="relative min-w-0 flex-1 truncate font-medium">{c.name}</span>
              {show && <span className="relative font-display font-semibold">{pct}%</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
