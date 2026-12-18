"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

// Big Days / Hours / Mins / Secs countdown.
// After zero: shows "Happening now" for `liveHours`, then hides itself.
export default function Countdown({ target, title, eyebrow, note, compact = false, link, image, liveHours = 0 }: {
  target: string;
  title: string;
  eyebrow?: string;
  note?: string;
  compact?: boolean;
  link?: { href: string; label: string };
  image?: string | null;
  liveHours?: number;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const start = new Date(target).getTime();
  const diff = now === null ? null : Math.max(0, start - now);
  const happening = diff === 0 && now !== null && now < start + liveHours * 3600_000;
  if (diff === 0 && !happening) return null;

  const all = diff === null
    ? ["--", "--", "--", "--"]
    : [Math.floor(diff / 86_400_000), Math.floor(diff / 3_600_000) % 24, Math.floor(diff / 60_000) % 60, Math.floor(diff / 1000) % 60]
        .map((n) => String(n).padStart(2, "0"));
  const labels = ["Days", "Hours", "Mins", "Secs"];
  const first = diff !== null && diff < 86_400_000 ? 1 : 0;

  return (
    <section
      className={`relative overflow-hidden text-center text-white ${compact ? "" : "bg-ink bg-cover bg-center px-4 py-8"}`}
      style={image && !compact ? { backgroundImage: `linear-gradient(rgba(17,17,17,.78), rgba(17,17,17,.88)), url(${image})` } : undefined}
    >
      {eyebrow && <p className="label-caps text-brand">{eyebrow}</p>}
      {title && <h2 className={`font-display font-semibold uppercase ${compact ? "text-base opacity-70" : "mt-2 text-[28px] leading-tight"}`}>{title}{!compact && !happening && !/ in$/i.test(title) ? " — starts in" : ""}</h2>}
      {happening ? (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-1.5 label-caps">
          <span className="size-2 animate-pulse rounded-full bg-white" /> Happening now
        </p>
      ) : (
        <div className="mx-auto mt-3 flex justify-center gap-2">
          {all.slice(first).map((value, i) => (
            <div key={i} className={`rounded-lg bg-white/10 ${compact ? "w-14 py-1.5" : "w-[72px] py-2"}`}>
              <p className={`font-display font-bold leading-none ${compact ? "text-3xl" : "text-[52px]"}`}>{value}</p>
              <p className="label-caps opacity-60">{labels[i + first]}</p>
            </div>
          ))}
        </div>
      )}
      {note && <p className="mt-4 text-sm opacity-70">{note}</p>}
      {link && (
        <Link href={link.href} className="mt-4 inline-block rounded-full bg-brand px-5 py-2 label-caps hover:bg-brand-dark">{link.label}</Link>
      )}
    </section>
  );
}
