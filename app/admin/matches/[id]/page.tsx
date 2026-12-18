"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Label, fromLocalInput, toLocalInput, useToast } from "@/components/admin/ui";
import { type AEvent, type AGroup, type AMatch, type APlayer, type AStage } from "@/lib/admin-types";
import { EVENT_LABEL } from "@/lib/format";
import { addedFor, clockNow, PERIOD_LABEL, statusFor, type Period } from "@/lib/clock";

type KickRow = { id: number; club_id: number; player_id: number | null; player_name: string | null; kick_no: number; scored: boolean };
const ADDED_FIELD: Partial<Record<Period, "added_1h" | "added_2h" | "added_et1" | "added_et2">> = { "1H": "added_1h", "2H": "added_2h", ET1: "added_et1", ET2: "added_et2" };
import MatchClock from "@/components/MatchClock";

// The next button(s) to show for each phase of the match
const NEXT: Record<Period, { to: Period; label: string; primary?: boolean }[]> = {
  NS: [{ to: "1H", label: "Kick off", primary: true }],
  "1H": [{ to: "HT", label: "Half time", primary: true }],
  HT: [{ to: "2H", label: "Start 2nd half", primary: true }],
  "2H": [{ to: "FT", label: "Full time", primary: true }, { to: "ET1", label: "Extra time" }],
  ET1: [{ to: "ETB", label: "ET half time", primary: true }],
  ETB: [{ to: "ET2", label: "Start ET 2nd half", primary: true }],
  ET2: [{ to: "FT", label: "Full time", primary: true }, { to: "PEN", label: "Penalties" }],
  PEN: [{ to: "FT", label: "Full time", primary: true }],
  FT: [],
};

const TYPES: AEvent["type"][] = ["goal", "penalty", "own_goal", "yellow", "red", "sub"];
const GOALS = ["goal", "penalty", "own_goal"];

// LIVE ENTRY — score buttons, match status, minute, and goals/cards/subs
export default function LiveEntry() {
  const { id } = useParams<{ id: string }>();
  const matchId = Number(id);
  const router = useRouter();
  const toast = useToast();

  const [match, setMatch] = useState<AMatch | null>(null);
  const [players, setPlayers] = useState<APlayer[]>([]);
  const [events, setEvents] = useState<AEvent[]>([]);
  const [details, setDetails] = useState({ round: "", stage: "", kickoff: "", venue: "", stream: "", tickets: "", highlights: "", stageId: "", groupId: "", roundName: "" });
  const [stages, setStages] = useState<AStage[]>([]);
  const [groups, setGroups] = useState<AGroup[]>([]);
  const [kicks, setKicks] = useState<KickRow[]>([]);
  const [kick, setKick] = useState({ club: "", player: "", name: "" });
  const [ev, setEv] = useState({ type: "goal" as AEvent["type"], minute: "", club: "", player: "", second: "", description: "", updateScore: true });

  const load = useCallback(async () => {
    const { data: m } = await supabase.from("matches").select("*, home:clubs!home_club_id(*), away:clubs!away_club_id(*), season:seasons(id, name, competition:competitions(id, name, short_name))").eq("id", matchId).maybeSingle();
    if (!m) return;
    const match = m as AMatch;
    setMatch(match);
    setDetails({ round: String(match.round ?? ""), stage: match.stage ?? "", kickoff: toLocalInput(match.kickoff_at), venue: match.venue ?? "", stream: match.stream_url ?? "", tickets: match.ticket_url ?? "", highlights: match.highlights_url ?? "",
      stageId: match.stage_id ? String(match.stage_id) : "", groupId: match.group_id ? String(match.group_id) : "", roundName: match.round_name ?? "" });
    const { data: st } = await supabase.from("stages").select("*").eq("season_id", match.season_id).order("sort_order");
    setStages((st ?? []) as AStage[]);
    const sids = (st ?? []).map((x) => x.id);
    const { data: gr } = sids.length ? await supabase.from("groups").select("*").in("stage_id", sids).order("name") : { data: [] };
    setGroups((gr ?? []) as AGroup[]);
    const { data: k } = await supabase.from("shootout_kicks").select("*").eq("match_id", matchId).order("kick_no");
    setKicks((k ?? []) as KickRow[]);
    const teams = [match.home_club_id, match.away_club_id];
    const [p, squads, e] = await Promise.all([
      supabase.from("players").select("id, name, slug, number, position, club_id").in("club_id", teams).order("number", { nullsFirst: false }),
      // National teams: players come from the squad list, with their national shirt number
      supabase.from("team_players").select("team_id, number, player:players(id, name, slug, number, position)").in("team_id", teams).eq("is_active", true),
      supabase.from("match_events").select("*").eq("match_id", matchId).order("minute", { ascending: false }).order("id", { ascending: false }),
    ]);
    const fromSquads = ((squads.data ?? []) as unknown as { team_id: number; number: number | null; player: APlayer }[])
      .map((r) => ({ ...r.player, number: r.number ?? r.player.number, club_id: r.team_id }));
    setPlayers([...((p.data ?? []) as APlayer[]), ...fromSquads].sort((a, b) => (a.number ?? 99) - (b.number ?? 99)));
    setEvents((e.data ?? []) as AEvent[]);
    setEv((cur) => ({ ...cur, club: cur.club || String(match.home_club_id) }));
  }, [matchId]);

  useEffect(() => { load(); }, [load]);

  async function update(patch: Partial<AMatch>, msg?: string) {
    if (!match) return;
    setMatch({ ...match, ...patch }); // update screen immediately
    const { error } = await supabase.from("matches").update(patch).eq("id", match.id);
    if (error) { toast.show(error.message, false); load(); }
    else if (msg) toast.show(msg);
  }

  if (!match) return <p className="text-ink-soft">Loading match…</p>;

  const home = match.home!, away = match.away!;
  const clubName = (cid: number | null) => (cid === home.id ? home.name : cid === away.id ? away.name : "");
  const playerName = (pid: number | null) => {
    const p = players.find((x) => x.id === pid);
    return p ? `${p.number ? `#${p.number} ` : ""}${p.name}` : "";
  };

  // For an own goal, the team credited is ev.club, but the player is from the OTHER team
  const playerClub = ev.type === "own_goal" ? (Number(ev.club) === home.id ? away.id : home.id) : Number(ev.club);
  const squad = players.filter((p) => p.club_id === playerClub);

  async function addEvent(e: React.FormEvent) {
    e.preventDefault();
    // Empty minute = take it from the live clock (e.g. 45+2)
    let minute = Number(ev.minute), extra: number | null = null;
    if (!ev.minute) {
      const c = clockNow(match!);
      if (!c.minute) return toast.show("Enter the minute (the match hasn't kicked off)", false);
      minute = c.minute;
      extra = c.extra;
    } else if (ev.minute.includes("+")) {
      const [a, b] = ev.minute.split("+");
      minute = Number(a);
      extra = Number(b) || null;
    }
    const { error } = await supabase.from("match_events").insert({
      match_id: match!.id,
      minute,
      extra_minute: extra,
      type: ev.type,
      club_id: Number(ev.club),
      player_id: ev.player ? Number(ev.player) : null,
      assist_player_id: ev.second ? Number(ev.second) : null,
      description: ev.description || null,
    });
    if (error) return toast.show(error.message, false);

    if (GOALS.includes(ev.type) && ev.updateScore) {
      const isHome = Number(ev.club) === home.id;
      await update(isHome ? { home_score: match!.home_score + 1 } : { away_score: match!.away_score + 1 });
    }
    toast.show(`${EVENT_LABEL[ev.type]} added`);
    setEv({ ...ev, player: "", second: "", description: "" });
    load();
  }

  async function deleteEvent(event: AEvent) {
    const isGoal = GOALS.includes(event.type);
    if (!confirm(`Delete this ${EVENT_LABEL[event.type].toLowerCase()}?${isGoal ? " The score will go down by 1." : ""}`)) return;
    await supabase.from("match_events").delete().eq("id", event.id);
    if (isGoal) {
      const isHome = event.club_id === home.id;
      await update(isHome ? { home_score: Math.max(0, match!.home_score - 1) } : { away_score: Math.max(0, match!.away_score - 1) });
    }
    toast.show("Event deleted");
    load();
  }

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    await update({
      round: details.round ? Number(details.round) : null,
      stage_id: details.stageId ? Number(details.stageId) : null,
      group_id: details.groupId ? Number(details.groupId) : null,
      round_name: details.roundName || null,
      kickoff_at: fromLocalInput(details.kickoff) ?? match!.kickoff_at,
      venue: details.venue || null,
      highlights_url: details.highlights || null,
      stream_url: details.stream.trim() || null,
      ticket_url: details.tickets.trim() || null,
    }, "Match details saved");
  }

  // One tap per phase — the clock runs by itself
  async function goTo(period: Period) {
    const patch: Partial<AMatch> = { period, status: statusFor(period) };
    if (period === "1H" || period === "2H" || period === "ET1" || period === "ET2") {
      patch.period_started_at = new Date().toISOString();
      patch.clock_offset = 0;
    }
    patch.minute = clockNow({ ...match!, ...patch } as AMatch).minute || null;
    await update(patch, PERIOD_LABEL[period]);
  }

  // ---------- Penalty shootout ----------
  // Next taker's team: whoever has taken fewer kicks (home first)
  const homeKicks = kicks.filter((k) => k.club_id === home.id).length;
  const awayKicks = kicks.filter((k) => k.club_id === away.id).length;
  const nextClub = kick.club ? Number(kick.club) : awayKicks < homeKicks ? away.id : home.id;

  async function addKick(scored: boolean) {
    const { error } = await supabase.from("shootout_kicks").insert({
      match_id: match!.id, club_id: nextClub,
      player_id: kick.player ? Number(kick.player) : null,
      player_name: kick.player ? null : kick.name || null,
      kick_no: kicks.length + 1, scored,
    });
    if (error) return toast.show(error.message, false);
    await syncPens([...kicks, { id: 0, club_id: nextClub, player_id: null, player_name: null, kick_no: 0, scored }]);
    setKick({ club: "", player: "", name: "" });
    load();
  }

  async function deleteKick(k: KickRow) {
    await supabase.from("shootout_kicks").delete().eq("id", k.id);
    await syncPens(kicks.filter((x) => x.id !== k.id));
    load();
  }

  // The shootout score is counted from the kicks — never typed
  async function syncPens(list: KickRow[]) {
    await update({
      home_pens: list.filter((k) => k.club_id === home.id && k.scored).length,
      away_pens: list.filter((k) => k.club_id === away.id && k.scored).length,
    });
  }

  async function deleteMatch() {
    if (!confirm(`Delete ${home.name} vs ${away.name}? This also deletes its events and votes, and cannot be undone.`)) return;
    await supabase.from("matches").delete().eq("id", match!.id);
    router.replace("/admin/matches");
  }

  const live = match.status === "live" || match.status === "halftime";

  return (
    <>
      <AdminTitle title="Live entry">
        <Link href={`/match/${match.slug ?? match.id}`} target="_blank"><Btn>View on site ↗</Btn></Link>
      </AdminTitle>

      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          {/* ---------- Scoreboard ---------- */}
          <div className="rounded-lg bg-ink p-5 text-white">
            <p className="text-center label-caps opacity-70">{match.season?.competition.name}{match.stage ? ` · ${match.stage}` : match.round ? ` · Round ${match.round}` : ""}{match.venue ? ` · ${match.venue}` : ""}</p>
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
              {[{ club: home, key: "home_score" as const }, null, { club: away, key: "away_score" as const }].map((side, i) =>
                side === null ? (
                  <span key={i} className="font-display text-5xl font-bold">:</span>
                ) : (
                  <div key={i} className="flex flex-col items-center gap-3">
                    <p className="text-center font-display text-xl font-semibold leading-tight">{side.club.name}</p>
                    <div className="flex items-center gap-3">
                      <button aria-label="minus" onClick={() => update({ [side.key]: Math.max(0, match[side.key] - 1) })} className="grid size-11 place-items-center rounded-full bg-white/10 text-2xl hover:bg-white/20">−</button>
                      <span className="w-14 text-center font-display text-[64px] font-bold leading-none">{match[side.key]}</span>
                      <button aria-label="plus" onClick={() => update({ [side.key]: match[side.key] + 1 })} className="grid size-11 place-items-center rounded-full bg-white/10 text-2xl hover:bg-white/20">+</button>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Clock + phase buttons */}
            <div className="mt-5 flex flex-col items-center gap-3">
              <p className="label-caps opacity-70">{PERIOD_LABEL[match.period]}</p>
              {live && (
                <p className="font-display text-5xl font-bold">
                  <MatchClock match={match} fallback="—" />
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                {NEXT[match.period].map((n) => (
                  <button key={n.to} onClick={() => goTo(n.to)}
                    className={`rounded-lg px-5 py-3 label-caps ${n.primary ? "bg-brand text-base hover:bg-brand-dark" : "bg-white/10 hover:bg-white/20"}`}>
                    {n.label}
                  </button>
                ))}
              </div>
              {(match.period === "1H" || match.period === "2H" || match.period === "ET1" || match.period === "ET2") && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="opacity-70">Correct clock:</span>
                  <button onClick={() => update({ clock_offset: match.clock_offset - 60 })} className="rounded bg-white/10 px-2.5 py-1">−1 min</button>
                  <button onClick={() => update({ clock_offset: match.clock_offset + 60 })} className="rounded bg-white/10 px-2.5 py-1">+1 min</button>
                </div>
              )}
              {ADDED_FIELD[match.period] && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="opacity-70">Added time (4th official&apos;s board):</span>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <button key={n} onClick={() => update({ [ADDED_FIELD[match.period]!]: n }, `+${n} min added`)}
                      className={`size-8 rounded font-display text-lg font-semibold ${addedFor(match) === n ? "bg-brand" : "bg-white/10 hover:bg-white/20"}`}>+{n}</button>
                  ))}
                  <input type="number" min={0} max={20} placeholder="+" className="w-12 rounded px-1 py-1 text-center text-ink" value={addedFor(match) ?? ""}
                    onChange={(e) => setMatch({ ...match, [ADDED_FIELD[match.period]!]: e.target.value === "" ? null : Number(e.target.value) })}
                    onBlur={() => update({ [ADDED_FIELD[match.period]!]: addedFor(match) })} />
                </div>
              )}
              {(match.home_pens != null || kicks.length > 0) && (
                <p className="font-display text-2xl font-bold">Penalties {match.home_pens ?? 0} – {match.away_pens ?? 0}</p>
              )}
              <details className="text-sm">
                <summary className="cursor-pointer opacity-60">Change phase manually / postpone</summary>
                <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                  {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
                    <button key={p} onClick={() => goTo(p)} className={`rounded px-2.5 py-1 ${match.period === p ? "bg-brand" : "bg-white/10"}`}>{PERIOD_LABEL[p]}</button>
                  ))}
                  <button onClick={() => update({ status: "postponed", period: "NS" }, "Postponed")} className="rounded bg-white/10 px-2.5 py-1">Postponed</button>
                </div>
              </details>
            </div>
            <p className="mt-3 text-center text-xs opacity-60">Fans see every change instantly. The minute counts by itself.</p>
          </div>

          {/* ---------- Goalkeepers (for clean sheets) ---------- */}
          <Card title="Goalkeepers">
            <p className="mb-3 text-sm text-ink-soft">Pick who played in goal. A clean sheet is credited automatically at full time if their team conceded nothing.</p>
            <div className="grid gap-3 md:grid-cols-2">
              {([[home, "home_keeper_id"], [away, "away_keeper_id"]] as const).map(([team, field]) => {
                const squad = players.filter((p) => p.club_id === team.id);
                const gks = squad.filter((p) => p.position === "Goalkeeper");
                return (
                  <Label key={field} label={team.name}>
                    <select className="field" value={match[field] ?? ""} onChange={(e) => update({ [field]: e.target.value ? Number(e.target.value) : null }, "Goalkeeper saved")}>
                      <option value="">— choose —</option>
                      {gks.length > 0 && <optgroup label="Goalkeepers">{gks.map((p) => <option key={p.id} value={p.id}>{p.number ? `#${p.number} ` : ""}{p.name}</option>)}</optgroup>}
                      <optgroup label="Others">{squad.filter((p) => p.position !== "Goalkeeper").map((p) => <option key={p.id} value={p.id}>{p.number ? `#${p.number} ` : ""}{p.name}</option>)}</optgroup>
                    </select>
                  </Label>
                );
              })}
            </div>
          </Card>

          {/* ---------- Penalty shootout ---------- */}
          {(match.period === "PEN" || kicks.length > 0) && (
            <Card title="Penalty shootout">
              <div className="grid gap-4 md:grid-cols-2">
                {[home, away].map((team) => (
                  <div key={team.id}>
                    <p className="mb-2 font-semibold">{team.name} <span className="font-display text-2xl">{kicks.filter((k) => k.club_id === team.id && k.scored).length}</span></p>
                    <ol className="space-y-1 text-sm">
                      {kicks.filter((k) => k.club_id === team.id).map((k, i) => (
                        <li key={k.id} className="flex items-center gap-2">
                          <span className={`size-3 rounded-full ${k.scored ? "bg-win" : "border-2 border-brand"}`} />
                          <span className="flex-1">{i + 1}. {playerName(k.player_id) || k.player_name || "Penalty"} — {k.scored ? "scored" : "missed"}</span>
                          <button className="label-caps text-brand-dark" onClick={() => deleteKick(k)}>Undo</button>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-md bg-page p-3">
                <p className="mb-2 label-caps text-ink-soft">Next kick</p>
                <div className="grid gap-2 md:grid-cols-3">
                  <select className="field" value={String(nextClub)} onChange={(e) => setKick({ club: e.target.value, player: "", name: "" })}>
                    <option value={home.id}>{home.name}</option>
                    <option value={away.id}>{away.name}</option>
                  </select>
                  <select className="field" value={kick.player} onChange={(e) => setKick({ ...kick, club: String(nextClub), player: e.target.value })}>
                    <option value="">Player not listed…</option>
                    {players.filter((p) => p.club_id === nextClub).map((p) => <option key={p.id} value={p.id}>{p.number ? `#${p.number} ` : ""}{p.name}</option>)}
                  </select>
                  {!kick.player && <input className="field" placeholder="Type the name (optional)" value={kick.name} onChange={(e) => setKick({ ...kick, club: String(nextClub), name: e.target.value })} />}
                </div>
                <div className="mt-3 flex gap-2">
                  <Btn kind="dark" className="flex-1 !bg-win" onClick={() => addKick(true)}>✓ Scored</Btn>
                  <Btn kind="primary" className="flex-1" onClick={() => addKick(false)}>✗ Missed</Btn>
                </div>
                <p className="mt-2 text-xs text-ink-soft">The shootout score updates by itself. Press Full time when it&apos;s over.</p>
              </div>
            </Card>
          )}

          {/* ---------- Add event ---------- */}
          <Card title="Add event">
            <form onSubmit={addEvent} className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button type="button" key={t} onClick={() => setEv({ ...ev, type: t, player: "", second: "" })}
                    className={`rounded-md px-3.5 py-2 label-caps ${ev.type === t ? "bg-ink text-white" : "border border-line bg-page"}`}>
                    {EVENT_LABEL[t]}
                  </button>
                ))}
              </div>

              <p className="text-xs text-ink-soft">Leave the minute empty to use the live clock. Type 45+2 for stoppage time.</p>
              <div className="grid gap-3 md:grid-cols-[90px_1fr_1fr_1fr]">
                <Label label="Minute"><input className="field" value={ev.minute} onChange={(e) => setEv({ ...ev, minute: e.target.value })} placeholder={live ? clockNow(match).label.replace("'", "") || "auto" : "e.g. 23"} /></Label>
                <Label label={ev.type === "own_goal" ? "Goal credited to" : "Team"}>
                  <select className="field" value={ev.club} onChange={(e) => setEv({ ...ev, club: e.target.value, player: "", second: "" })}>
                    <option value={home.id}>{home.name}</option>
                    <option value={away.id}>{away.name}</option>
                  </select>
                </Label>
                <Label label={ev.type === "sub" ? "Player on" : ev.type === "own_goal" ? "Player (other team)" : "Player"}>
                  <select className="field" value={ev.player} onChange={(e) => setEv({ ...ev, player: e.target.value })}>
                    <option value="">{squad.length ? "Choose…" : "No players added"}</option>
                    {squad.map((p) => <option key={p.id} value={p.id}>{p.number ? `#${p.number} ` : ""}{p.name}</option>)}
                  </select>
                </Label>
                {(ev.type === "goal" || ev.type === "penalty" || ev.type === "sub") && (
                  <Label label={ev.type === "sub" ? "Player off" : "Assist (optional)"}>
                    <select className="field" value={ev.second} onChange={(e) => setEv({ ...ev, second: e.target.value })}>
                      <option value="">—</option>
                      {squad.map((p) => <option key={p.id} value={p.id}>{p.number ? `#${p.number} ` : ""}{p.name}</option>)}
                    </select>
                  </Label>
                )}
              </div>

              <Label label="Short description (shown on site, optional)">
                <input className="field" value={ev.description} onChange={(e) => setEv({ ...ev, description: e.target.value })} placeholder="e.g. Header from a corner" />
              </Label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {GOALS.includes(ev.type) ? (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={ev.updateScore} onChange={(e) => setEv({ ...ev, updateScore: e.target.checked })} />
                    Also add 1 to the score
                  </label>
                ) : <span />}
                <Btn kind="dark">Add {EVENT_LABEL[ev.type].toLowerCase()}</Btn>
              </div>
            </form>
          </Card>

          {/* ---------- Details ---------- */}
          <Card title="Match details">
            <form onSubmit={saveDetails} className="grid gap-3 md:grid-cols-2">
              <Label label="Round"><input className="field" type="number" value={details.round} onChange={(e) => setDetails({ ...details, round: e.target.value })} /></Label>
              <Label label="Stage">
                <select className="field" value={details.stageId} onChange={(e) => setDetails({ ...details, stageId: e.target.value, groupId: "" })}>
                  <option value="">—</option>
                  {stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
                </select>
              </Label>
              {stages.find((st) => String(st.id) === details.stageId)?.type === "groups" && (
                <Label label="Group">
                  <select className="field" value={details.groupId} onChange={(e) => setDetails({ ...details, groupId: e.target.value })}>
                    <option value="">—</option>
                    {groups.filter((g) => String(g.stage_id) === details.stageId).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </Label>
              )}
              {stages.find((st) => String(st.id) === details.stageId)?.type === "knockout" && (
                <Label label="Knockout round"><input className="field" list="ko" value={details.roundName} onChange={(e) => setDetails({ ...details, roundName: e.target.value })} placeholder="Semi-final" />
                  <datalist id="ko">{["Round of 16", "Quarter-final", "Semi-final", "Third place", "Final"].map((r) => <option key={r} value={r} />)}</datalist>
                </Label>
              )}
              <Label label="Kick-off (Nepal time)"><input className="field" type="datetime-local" value={details.kickoff} onChange={(e) => setDetails({ ...details, kickoff: e.target.value })} /></Label>
              <Label label="Venue"><input className="field" value={details.venue} onChange={(e) => setDetails({ ...details, venue: e.target.value })} /></Label>
              <Label label="Stream link"><input className="field" type="url" value={details.stream} onChange={(e) => setDetails({ ...details, stream: e.target.value })} placeholder="https://youtube.com/live/…" /></Label>
              <Label label="Book your tickets link"><input className="field" type="url" value={details.tickets} onChange={(e) => setDetails({ ...details, tickets: e.target.value })} placeholder="https://… ticket seller page" /></Label>
              <Label label="Highlights (YouTube link)"><input className="field" value={details.highlights} onChange={(e) => setDetails({ ...details, highlights: e.target.value })} placeholder="https://youtube.com/watch?v=…" /></Label>
              <div className="flex justify-between md:col-span-2">
                <Btn type="button" kind="danger" onClick={deleteMatch}>Delete match</Btn>
                <Btn kind="dark">Save details</Btn>
              </div>
            </form>
          </Card>
        </div>

        {/* ---------- Event list ---------- */}
        <Card title="Events" className="h-fit">
          {events.length === 0 && <p className="text-ink-soft">No events yet.</p>}
          <div className="divide-y divide-line">
            {events.map((e) => (
              <div key={e.id} className="flex items-start gap-3 py-3">
                <span className={`w-14 font-display text-xl font-semibold ${GOALS.includes(e.type) ? "text-brand-dark" : "text-ink-soft"}`}>{e.minute}{e.extra_minute ? `+${e.extra_minute}` : ""}&apos;</span>
                <div className="flex-1 text-sm">
                  <p className="font-semibold">{EVENT_LABEL[e.type]} — {clubName(e.club_id)}</p>
                  <p className="text-ink-soft">
                    {[playerName(e.player_id), e.assist_player_id ? `${e.type === "sub" ? "off" : "assist"}: ${playerName(e.assist_player_id)}` : "", e.description].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <button onClick={() => deleteEvent(e)} className="label-caps text-brand-dark">Delete</button>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-soft">The league table and player stats update automatically from these.</p>
        </Card>
      </div>
      {toast.node}
    </>
  );
}
