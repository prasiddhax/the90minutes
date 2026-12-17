"use client";

import { useEffect, useState } from "react";

// "Kicks off in 1h 42m" — only shown in the last 24 hours before kick-off
export default function KickoffCountdown({ kickoff }: { kickoff: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  if (now === null) return null;
  const diff = new Date(kickoff).getTime() - now;
  if (diff <= 0 || diff > 24 * 3600_000) return null;

  const h = Math.floor(diff / 3600_000);
  const m = Math.floor(diff / 60_000) % 60;

  return (
    <div className="mt-3 flex items-center gap-1.5 border-t border-line pt-2.5 label-caps text-brand-dark">
      <span className="size-1.5 rounded-full bg-brand" />
      Kicks off in {h > 0 ? `${h}h ` : ""}{m}m
    </div>
  );
}
