"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDeviceId } from "@/lib/device";
import { lakhToRs, npr } from "@/lib/auction";

const KEY = "t90-auction-guess";

// "Guess the top price" — before the auction starts
export default function PriceGuess({ auctionId, count }: { auctionId: number; count: number }) {
  const [value, setValue] = useState("");
  const [mine, setMine] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    try { const m = JSON.parse(localStorage.getItem(KEY) ?? "{}"); if (m[auctionId]) setMine(m[auctionId]); } catch {}
  }, [auctionId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const rs = lakhToRs(value);
    if (!rs || rs <= 0) return setErr("Enter a price in lakh, e.g. 25");
    setBusy(true);
    const { error } = await supabase.from("auction_guesses").insert({ auction_id: auctionId, device_id: getDeviceId(), guess: rs });
    setBusy(false);
    if (error && error.code !== "23505") return setErr("Guesses are closed.");
    setMine(rs);
    try { const m = JSON.parse(localStorage.getItem(KEY) ?? "{}"); m[auctionId] = rs; localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
  }

  return (
    <div className="rounded-lg border border-line bg-surface p-5">
      <p className="font-display text-2xl font-bold uppercase leading-tight">Guess the top price</p>
      <p className="mt-1 text-sm text-ink-soft">What will the most expensive player go for? We reveal how close fans got after the auction.{count > 0 ? ` ${count} guess${count === 1 ? "" : "es"} so far.` : ""}</p>
      {mine ? (
        <p className="mt-4 rounded-md bg-brand-subtle px-3 py-2.5 text-sm">Your guess: <b>{npr(mine)}</b>. Results after the auction.</p>
      ) : (
        <form onSubmit={submit} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <input className="field w-full pr-14" inputMode="decimal" value={value} onChange={(e) => { setValue(e.target.value.replace(/[^0-9.]/g, "")); setErr(""); }} placeholder="e.g. 25" />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">lakh</span>
          </div>
          <button disabled={busy || !value} className="rounded-md bg-ink px-4 label-caps text-white disabled:opacity-40">Guess</button>
        </form>
      )}
      {err && <p className="mt-2 text-sm text-brand-dark">{err}</p>}
    </div>
  );
}
