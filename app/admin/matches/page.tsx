"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Label, Pill, fromLocalInput, useToast } from "@/components/admin/ui";
import { STATUS_LABEL, type AClub, type AComp, type AGroup, type AMatch, type AStage } from "@/lib/admin-types";

export default function MatchesAdmin() {
  const [matches, setMatches] = useState<AMatch[]>([]);
  const [clubs, setClubs] = useState<AClub[]>([]);
  const [seasonId, setSeasonId] = useState<number | null>(null);
  const [comps, setComps] = useState<AComp[]>([]);
  const [compId, setCompId] = useState<number | null>(null);
  const [round, setRound] = useState<number | "all">("all");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ round: "1", home: "", away: "", kickoff: "", venue: "", stream: "", tickets: "", stage: "", group: "", roundName: "" });
  const [stages, setStages] = useState<AStage[]>([]);
  const [groups, setGroups] = useState<AGroup[]>([]);
  const toast = useToast();

  async function load(cid = compId) {
    const { data: cs } = await supabase.from("competitions").select("*").order("sort_order").order("name");
    const list = (cs ?? []) as AComp[];
    setComps(list);
    const chosen = cid ?? list.find((c) => c.type === "league")?.id ?? list[0]?.id ?? null;
    setCompId(chosen);
    if (!chosen) return;
    const { data: season } = await supabase.from("seasons").select("id").eq("competition_id", chosen).eq("is_current", true).order("id", { ascending: false }).limit(1).maybeSingle();
    setSeasonId(season?.id ?? null);
    if (season) {
      const { data: st } = await supabase.from("stages").select("*").eq("season_id", season.id).order("sort_order");
      setStages((st ?? []) as AStage[]);
      const ids = (st ?? []).map((x) => x.id);
      const { data: gr } = ids.length ? await supabase.from("groups").select("*").in("stage_id", ids).order("name") : { data: [] };
      setGroups((gr ?? []) as AGroup[]);
      setForm((f) => ({ ...f, stage: st?.[0] ? String(st[0].id) : "", group: "", roundName: "" }));
    } else { setStages([]); setGroups([]); }
    const [m, c] = await Promise.all([
      season ? supabase.from("matches").select("*, home:clubs!home_club_id(*), away:clubs!away_club_id(*)").eq("season_id", season.id).order("kickoff_at") : Promise.resolve({ data: [] }),
      supabase.from("clubs").select("*").order("team_type").order("name"),
    ]);
    setMatches((m.data ?? []) as AMatch[]);
    setClubs((c.data ?? []) as AClub[]);
    setRound("all");
  }
  useEffect(() => { load(); }, []);

  const rounds = useMemo(() => [...new Set(matches.map((m) => m.round ?? 0))].sort((a, b) => a - b), [matches]);
  const stageName = (id: number | null) => stages.find((st) => st.id === id)?.name;
  const groupName = (id: number | null) => groups.find((g) => g.id === id)?.name;
  const shown = round === "all" ? matches : matches.filter((m) => (m.round ?? 0) === round);

  async function addMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!seasonId) return;
    if (form.home === form.away) return toast.show("Home and away must be different clubs", false);
    const { error } = await supabase.from("matches").insert({
      season_id: seasonId,
      round: stages.find((st) => String(st.id) === form.stage)?.type === "knockout" ? null : Number(form.round) || null,
      home_club_id: Number(form.home),
      away_club_id: Number(form.away),
      kickoff_at: fromLocalInput(form.kickoff),
      venue: form.venue || null,
      stream_url: form.stream.trim() || null,
      ticket_url: form.tickets.trim() || null,
      stage_id: form.stage ? Number(form.stage) : null,
      group_id: form.group ? Number(form.group) : null,
      round_name: form.roundName || null,
    });
    if (error) return toast.show(error.message, false);
    toast.show("Match added");
    setForm({ ...form, home: "", away: "", stream: "", tickets: "" }); // keep round, date and venue for quick entry
    load();
  }

  return (
    <>
      <AdminTitle title="Matches">
        <span className="self-center text-sm text-ink-soft">Opponent not listed? Add it in Teams &amp; clubs.</span>
        <Btn kind="primary" onClick={() => setAdding((v) => !v)}>{adding ? "Close" : "+ Add match"}</Btn>
      </AdminTitle>

      {adding && (
        <Card title="Add a fixture" className="mb-4">
          <form onSubmit={addMatch} className="grid gap-3 md:grid-cols-6">
            <div className="md:col-span-2">
              <Label label="Stage">
                <select className="field" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value, group: "" })}>
                  <option value="">—</option>
                  {stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
                </select>
              </Label>
            </div>
            {stages.find((st) => String(st.id) === form.stage)?.type === "groups" && (
              <div className="md:col-span-2">
                <Label label="Group">
                  <select className="field" required value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })}>
                    <option value="">Choose…</option>
                    {groups.filter((g) => String(g.stage_id) === form.stage).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </Label>
              </div>
            )}
            {stages.find((st) => String(st.id) === form.stage)?.type === "knockout" ? (
              <div className="md:col-span-2">
                <Label label="Knockout round">
                  <input className="field" list="ko-rounds" required value={form.roundName} onChange={(e) => setForm({ ...form, roundName: e.target.value })} placeholder="Semi-final" />
                  <datalist id="ko-rounds">{["Round of 16", "Quarter-final", "Semi-final", "Third place", "Final"].map((r) => <option key={r} value={r} />)}</datalist>
                </Label>
              </div>
            ) : (
              <Label label="Round / matchday"><input className="field" type="number" min={1} value={form.round} onChange={(e) => setForm({ ...form, round: e.target.value })} /></Label>
            )}
            <div className="md:col-span-2">
              <Label label="Home club">
                <select className="field" required value={form.home} onChange={(e) => setForm({ ...form, home: e.target.value })}>
                  <option value="">Choose…</option>
                  <TeamOptions clubs={clubs} />
                </select>
              </Label>
            </div>
            <div className="md:col-span-2">
              <Label label="Away club">
                <select className="field" required value={form.away} onChange={(e) => setForm({ ...form, away: e.target.value })}>
                  <option value="">Choose…</option>
                  <TeamOptions clubs={clubs} />
                </select>
              </Label>
            </div>
            <Label label="Kick-off (Nepal time)"><input className="field" type="datetime-local" required value={form.kickoff} onChange={(e) => setForm({ ...form, kickoff: e.target.value })} /></Label>
            <div className="md:col-span-4"><Label label="Venue"><input className="field" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="e.g. Dasharath Stadium" /></Label></div>
            <div className="md:col-span-3"><Label label="Stream link (optional)"><input className="field" type="url" value={form.stream} onChange={(e) => setForm({ ...form, stream: e.target.value })} placeholder="https://youtube.com/live/… or TV channel page" /></Label></div>
            <div className="md:col-span-3"><Label label="Book your tickets link (optional)"><input className="field" type="url" value={form.tickets} onChange={(e) => setForm({ ...form, tickets: e.target.value })} placeholder="https://… ticket seller page" /></Label></div>
            <div className="flex items-end md:col-span-2"><Btn kind="dark" className="w-full">Add match</Btn></div>
          </form>
        </Card>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select className="field max-w-xs" value={compId ?? ""} onChange={(e) => load(Number(e.target.value))}>
          {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {!seasonId && <span className="text-sm text-brand-dark">This competition has no current season — add one in Competitions.</span>}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {(["all", ...rounds] as const).map((r) => (
          <button key={r} onClick={() => setRound(r)} className={`rounded-full px-3.5 py-1.5 label-caps ${round === r ? "bg-ink text-white" : "border border-line bg-surface"}`}>
            {r === "all" ? "All rounds" : `Round ${r}`}
          </button>
        ))}
      </div>

      <Card>
        {shown.length === 0 && <p className="text-ink-soft">No matches yet. Use “+ Add match”.</p>}
        <div className="divide-y divide-line">
          {shown.map((m) => {
            const live = m.status === "live" || m.status === "halftime";
            return (
              <div key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="w-32 text-sm text-ink-soft">
                  {new Date(m.kickoff_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className="min-w-[200px] flex-1 font-display text-lg font-semibold">
                  {m.home?.name} <span className="text-ink-soft">{m.status === "scheduled" || m.status === "postponed" ? "vs" : `${m.home_score} – ${m.away_score}`}</span> {m.away?.name}
                </span>
                <span className="w-40 truncate text-sm text-ink-soft">{[stageName(m.stage_id), groupName(m.group_id), m.round_name].filter(Boolean).join(" · ")}</span>
                <Pill text={STATUS_LABEL[m.status] + (live && m.minute ? ` ${m.minute}'` : "")} tone={live ? "red" : m.status === "finished" ? "dark" : "grey"} />
                <Link href={`/admin/matches/${m.id}`}><Btn kind={live ? "primary" : "outline"}>{live ? "Live entry" : "Open"}</Btn></Link>
              </div>
            );
          })}
        </div>
      </Card>
      {toast.node}
    </>
  );
}

function TeamOptions({ clubs }: { clubs: AClub[] }) {
  return (
    <>
      <optgroup label="Clubs">{clubs.filter((c) => c.team_type === "club").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
      <optgroup label="National teams">{clubs.filter((c) => c.team_type === "national").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
    </>
  );
}
