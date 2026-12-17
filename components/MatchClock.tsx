"use client";

import { useEffect, useState } from "react";
import { clockNow, type ClockFields } from "@/lib/clock";

// Ticking minute shown on live cards and the match page — calculated in each fan's browser
export default function MatchClock({ match, fallback }: { match: ClockFields; fallback?: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);

  if (now === null) return <>{fallback ?? "Live"}</>;
  return <>{clockNow(match, now).label || fallback || "Live"}</>;
}
