"use client";

import { useEffect, useState } from "react";

// Big Days / Hours / Mins / Secs countdown. Hides itself when it reaches zero.
export default function Countdown({ target, title, eyebrow, note, compact = false }: {
  target: string;
  title: string;
  eyebrow?: string;
  note?: string;
  compact?: boolean;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const diff = now === null ? null : Math.max(0, new Date(target).getTime() - now);
  if (diff === 0) return null;

  const all = diff === null
    ? ["--", "--", "--", "--"]
    : [Math.floor(diff / 86_400_000), Math.floor(diff / 3_600_000) % 24, Math.floor(diff / 60_000) % 60, Math.floor(diff / 1000) % 60]
        .map((n) => String(n).padStart(2, "0"));
  const labels = ["Days", "Hours", "Mins", "Secs"];
  // Under a day: drop the "Days" box
  const start = diff !== null && diff < 86_400_000 ? 1 : 0;

  return (
    <section className={`text-center text-white ${compact ? "" : "bg-ink px-4 py-8"}`}>
      {eyebrow && <p className="label-caps text-brand">{eyebrow}</p>}
      {title && <h2 className={`font-display font-semibold uppercase ${compact ? "text-base opacity-70" : "mt-2 text-[28px]"}`}>{title}</h2>}
      <div className="mx-auto mt-3 flex justify-center gap-2">
        {all.slice(start).map((value, i) => (
          <div key={i} className={`rounded-lg bg-white/10 ${compact ? "w-14 py-1.5" : "w-[76px] py-2"}`}>
            <p className={`font-display font-bold leading-none ${compact ? "text-3xl" : "text-[56px]"}`}>{value}</p>
            <p className="label-caps opacity-60">{labels[i + start]}</p>
          </div>
        ))}
      </div>
      {note && <p className="mt-4 text-sm opacity-70">{note}</p>}
    </section>
  );
}
