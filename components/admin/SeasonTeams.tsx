"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, useToast } from "@/components/admin/ui";
import type { AClub } from "@/lib/admin-types";

// Which clubs/national teams are in this competition this season (used by the Clubs and Players pages)
export default function SeasonTeams({ seasonId, international }: { seasonId: number; international: boolean }) {
  const toast = useToast();
  const [teams, setTeams] = useState<AClub[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    supabase.from("clubs").select("*").order("name").then(({ data }) => setTeams((data ?? []) as AClub[]));
    supabase.from("competition_teams").select("team_id").eq("season_id", seasonId).then(({ data }) => setChosen((data ?? []).map((r) => r.team_id)));
  }, [seasonId]);

  async function toggle(id: number, on: boolean) {
    const { error } = on
      ? await supabase.from("competition_teams").insert({ season_id: seasonId, team_id: id })
      : await supabase.from("competition_teams").delete().eq("season_id", seasonId).eq("team_id", id);
    if (error) return toast.show(error.message, false);
    setChosen(on ? [...chosen, id] : chosen.filter((x) => x !== id));
  }

  const list = teams.filter((t) => (international ? t.team_type === "national" : t.team_type === "club"));
  const names = list.filter((t) => chosen.includes(t.id)).map((t) => t.name);

  return (
    <Card title={`Teams in this competition (${chosen.length})`}>
      <p className="mb-3 text-sm text-ink-soft">{names.length ? names.join(", ") : "None yet — tick the teams taking part. They then appear under this competition on the Clubs and Players pages."}</p>
      <button className="label-caps text-brand-dark" onClick={() => setOpen(!open)}>{open ? "Done" : "Choose teams"}</button>
      {open && (
        <div className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => (
            <label key={t.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={chosen.includes(t.id)} onChange={(e) => toggle(t.id, e.target.checked)} />
              {t.name}
            </label>
          ))}
        </div>
      )}
      {toast.node}
    </Card>
  );
}
