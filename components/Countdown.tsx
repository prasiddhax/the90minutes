"use client";

import { useEffect, useState } from "react";

export default function Countdown({ target, title, eyebrow, note }: {
  target: string;   // ISO date of kick-off
  title: string;    // e.g. "Season kicks off in"
  eyebrow?: string; // e.g. "Nepal Football League 2026/27"
  note?: string;    // e.g. "First match: …"
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer); // stop ticking when the component goes away
  }, []);

  const diff = now === null ? null : Math.max(0, new Date(target).getTime() - now);
  if (diff === 0) return null; // countdown finished — hide it

  const parts = diff === null
    ? ["--", "--", "--", "--"]
    : [
        Math.floor(diff / 86_400_000),
        Math.floor(diff / 3_600_000) % 24,
        Math.floor(diff / 60_000) % 60,
        Math.floor(diff / 1000) % 60,
      ].map((n) => String(n).padStart(2, "0"));

  return (
    <section className="bg-ink px-4 py-8 text-center text-white">
      {eyebrow && <p className="font-display text-[13px] font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
      <h2 className="mt-2 font-display text-[28px] font-semibold uppercase">{title}</h2>
      <div className="mx-auto mt-4 flex max-w-sm justify-center gap-2">
        {parts.map((value, i) => (
          <div key={i} className="w-[76px] rounded-lg bg-white/10 py-2">
            <p className="font-display text-[56px] font-bold leading-none">{value}</p>
            <p className="font-display text-[13px] font-semibold uppercase tracking-wider opacity-60">
              {["Days", "Hours", "Mins", "Secs"][i]}
            </p>
          </div>
        ))}
      </div>
      {note && <p className="mt-4 text-sm opacity-70">{note}</p>}
    </section>
  );
}