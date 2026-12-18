"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// Listens for score/event changes in the database and refreshes the page instantly.
// matchId given = only that match; no matchId = any match (homepage, fixtures).
export default function LiveRefresh({ matchId }: { matchId?: number }) {
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 400); // group quick bursts of changes
    };

    const channel = supabase
      .channel(`live-${matchId ?? "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", ...(matchId ? { filter: `id=eq.${matchId}` } : {}) }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "match_events", ...(matchId ? { filter: `match_id=eq.${matchId}` } : {}) }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "shootout_kicks", ...(matchId ? { filter: `match_id=eq.${matchId}` } : {}) }, refresh)
      .subscribe();

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [matchId, router]);

  return null;
}
