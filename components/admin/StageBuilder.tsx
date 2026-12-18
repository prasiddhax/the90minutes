"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Btn, Card, Label, useToast } from "@/components/admin/ui";
import type { AClub, AGroup, AStage } from "@/lib/admin-types";

const TYPE_HELP: Record<AStage["type"], string> = {
  league: "One table — everyone in one league (e.g. League phase)",
  groups: "Several tables — Group A, Group B… (e.g. World Cup qualifiers)",
  knockout: "Bracket — Quarter-finals → Semi-finals → Final",
  friendly: "Results only, no table",
};

// FORMAT BUILDER — the stages of one season, in order
export default function StageBuilder({ seasonId, seasonName }: { seasonId: number; seasonName: string }) {
  const toast = useToast();
  const [stages, setStages] = useState<AStage[]>([]);
  const [groups, setGroups] = useState<AGroup[]>([]);
  const [members, setMembers] = useState<{ group_id: number; team_id: number }[]>([]);
  const [teams, setTeams] = useState<AClub[]>([]);
  const [openGroup, setOpenGroup] = useState<number | null>(null);

  const load = useCallback(async () => {
    const { data: st } = await supabase.from("stages").select("*").eq("season_id", seasonId).order("sort_order");
    const list = (st ?? []) as AStage[];
    setStages(list);
    const ids = list.map((s) => s.id);
    const { data: gr } = ids.length ? await supabase.from("groups").select("*").in("stage_id", ids).order("sort_order").order("name") : { data: [] };
    setGroups((gr ?? []) as AGroup[]);
    const gids = (gr ?? []).map((g) => g.id);
    const { data: gt } = gids.length ? await supabase.from("group_teams").select("group_id, team_id").in("group_id", gids) : { data: [] };
    setMembers(gt ?? []);
  }, [seasonId]);

  useEffect(() => {
    load();
    supabase.from("clubs").select("*").order("team_type").order("name").then(({ data }) => setTeams((data ?? []) as AClub[]));
  }, [load]);

  const patchLocal = (id: number, patch: Partial<AStage>) => setStages(stages.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  async function saveStage(s: AStage) {
    const { error } = await supabase.from("stages").update({ name: s.name, type: s.type, sort_order: s.sort_order, qualify_count: s.qualify_count, relegate_count: s.relegate_count }).eq("id", s.id);
    toast.show(error ? error.message : `${s.name} saved`, !error);
  }

  async function addStage() {
    const name = prompt("Stage name, e.g. League phase, Group stage, Playoffs, Knockout");
    if (!name) return;
    const { error } = await supabase.from("stages").insert({ season_id: seasonId, name, type: "league", sort_order: stages.length });
    if (error) return toast.show(error.message, false);
    load();
  }

  async function removeStage(s: AStage) {
    if (!confirm(`Delete the stage "${s.name}"? Its matches stay, but lose their stage.`)) return;
    await supabase.from("stages").delete().eq("id", s.id);
    load();
  }

  async function addGroup(stage: AStage) {
    const next = `Group ${String.fromCharCode(65 + groups.filter((g) => g.stage_id === stage.id).length)}`;
    const name = prompt("Group name", next);
    if (!name) return;
    await supabase.from("groups").insert({ stage_id: stage.id, name, sort_order: groups.length });
    load();
  }

  async function removeGroup(g: AGroup) {
    if (!confirm(`Delete ${g.name}?`)) return;
    await supabase.from("groups").delete().eq("id", g.id);
    load();
  }

  async function toggleTeam(groupId: number, teamId: number, on: boolean) {
    if (on) await supabase.from("group_teams").insert({ group_id: groupId, team_id: teamId });
    else await supabase.from("group_teams").delete().eq("group_id", groupId).eq("team_id", teamId);
    setMembers(on ? [...members, { group_id: groupId, team_id: teamId }] : members.filter((m) => !(m.group_id === groupId && m.team_id === teamId)));
  }

  return (
    <Card title={`Format — ${seasonName}`}>
      <p className="mb-4 text-sm text-ink-soft">
        Build the competition in order, e.g. <b>League phase</b> (top 4 qualify) → <b>Playoffs</b> (knockout).
        When you add a match, you choose its stage and group.
      </p>

      <div className="space-y-4">
        {stages.map((s, i) => (
          <div key={s.id} className="rounded-lg border border-line p-4">
            <div className="grid items-end gap-3 md:grid-cols-[40px_1.5fr_1.5fr_90px_90px_auto]">
              <span className="font-display text-2xl font-bold text-ink-soft">{i + 1}</span>
              <Label label="Stage name"><input className="field" value={s.name} onChange={(e) => patchLocal(s.id, { name: e.target.value })} /></Label>
              <Label label="Type">
                <select className="field" value={s.type} onChange={(e) => patchLocal(s.id, { type: e.target.value as AStage["type"] })}>
                  <option value="league">League table</option>
                  <option value="groups">Groups</option>
                  <option value="knockout">Knockout</option>
                  <option value="friendly">Friendlies (no table)</option>
                </select>
              </Label>
              <Label label="Top qualify"><input className="field" type="number" min={0} value={s.qualify_count} disabled={s.type === "knockout" || s.type === "friendly"} onChange={(e) => patchLocal(s.id, { qualify_count: Number(e.target.value) })} /></Label>
              <Label label="Relegated"><input className="field" type="number" min={0} value={s.relegate_count} disabled={s.type !== "league"} onChange={(e) => patchLocal(s.id, { relegate_count: Number(e.target.value) })} /></Label>
              <div className="flex gap-2">
                <Btn kind="dark" onClick={() => saveStage({ ...s, sort_order: i })}>Save</Btn>
                <Btn kind="danger" onClick={() => removeStage(s)}>Delete</Btn>
              </div>
            </div>
            <p className="mt-2 text-xs text-ink-soft">{TYPE_HELP[s.type]}</p>

            {s.type === "groups" && (
              <div className="mt-4 space-y-2">
                {groups.filter((g) => g.stage_id === s.id).map((g) => {
                  const inGroup = members.filter((m) => m.group_id === g.id).map((m) => m.team_id);
                  return (
                    <div key={g.id} className="rounded-md bg-page p-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-semibold">{g.name}</span>
                        <span className="flex-1 text-sm text-ink-soft">
                          {inGroup.length ? teams.filter((t) => inGroup.includes(t.id)).map((t) => t.name).join(", ") : "No teams yet"}
                        </span>
                        <button className="label-caps" onClick={() => setOpenGroup(openGroup === g.id ? null : g.id)}>{openGroup === g.id ? "Done" : "Choose teams"}</button>
                        <button className="label-caps text-brand-dark" onClick={() => removeGroup(g)}>Delete</button>
                      </div>
                      {openGroup === g.id && (
                        <div className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                          {teams.map((t) => (
                            <label key={t.id} className="flex items-center gap-2 text-sm">
                              <input type="checkbox" checked={inGroup.includes(t.id)} onChange={(e) => toggleTeam(g.id, t.id, e.target.checked)} />
                              {t.name}{t.team_type === "national" ? " (national team)" : ""}
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                <Btn onClick={() => addGroup(s)}>+ Add group</Btn>
              </div>
            )}
          </div>
        ))}
      </div>
      <Btn className="mt-4" kind="primary" onClick={addStage}>+ Add stage</Btn>
      {toast.node}
    </Card>
  );
}
