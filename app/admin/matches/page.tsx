"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Label, Pill, fromLocalInput, useToast } from "@/components/admin/ui";
import { STATUS_LABEL, type AClub, type AMatch } from "@/lib/admin-types";

export default function MatchesAdmin() {
  const [matches, setMatches] = useState<AMatch[]>([]);
  const [clubs, setClubs] = useState<AClub[]>([]);
  const [seasonId, setSeasonId] = useState<number | null>(null);
  const [round, setRound] = useState<number | "all">("all");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ round: "1", home: "", away: "", kickoff: "", venue: "" });
  const toast = useToast();

  async function load() {
    const { data: season } = await supabase.from("seasons").select("id").eq("is_current", true).order("id", { ascending: false }).limit(1).maybeSingle();
    if (!season) return;
    setSeasonId(season.id);
    const [m, c] = await Promise.all([
      supabase.from("matches").select("*, home:clubs!home_club_id(*), away:clubs!away_club_id(*)").eq("season_id", season.id).order("kickoff_at"),
      supabase.from("clubs").select("*").order("name"),
    ]);
    setMatches((m.data ?? []) as AMatch[]);
    setClubs((c.data ?? []) as AClub[]);
  }
  useEffect(() => { load(); }, []);

  const rounds = useMemo(() => [...new Set(matches.map((m) => m.round ?? 0))].sort((a, b) => a - b), [matches]);
  const shown = round === "all" ? matches : matches.filter((m) => (m.round ?? 0) === round);

  async function addMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!seasonId) return;
    if (form.home === form.away) return toast.show("Home and away must be different clubs", false);
    const { error } = await supabase.from("matches").insert({
      season_id: seasonId,
      round: Number(form.round) || null,
      home_club_id: Number(form.home),
      away_club_id: Number(form.away),
      kickoff_at: fromLocalInput(form.kickoff),
      venue: form.venue || null,
    });
    if (error) return toast.show(error.message, false);
    toast.show("Match added");
    setForm({ ...form, home: "", away: "" }); // keep round, date and venue for quick entry
    load();
  }

  return (
    <>
      <AdminTitle title="Matches">
        <Btn kind="primary" onClick={() => setAdding((v) => !v)}>{adding ? "Close" : "+ Add match"}</Btn>
      </AdminTitle>

      {adding && (
        <Card title="Add a fixture" className="mb-4">
          <form onSubmit={addMatch} className="grid gap-3 md:grid-cols-6">
            <Label label="Round"><input className="field" type="number" min={1} value={form.round} onChange={(e) => setForm({ ...form, round: e.target.value })} /></Label>
            <div className="md:col-span-2">
              <Label label="Home club">
                <select className="field" required value={form.home} onChange={(e) => setForm({ ...form, home: e.target.value })}>
                  <option value="">Choose…</option>
                  {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Label>
            </div>
            <div className="md:col-span-2">
              <Label label="Away club">
                <select className="field" required value={form.away} onChange={(e) => setForm({ ...form, away: e.target.value })}>
                  <option value="">Choose…</option>
                  {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Label>
            </div>
            <Label label="Kick-off (Nepal time)"><input className="field" type="datetime-local" required value={form.kickoff} onChange={(e) => setForm({ ...form, kickoff: e.target.value })} /></Label>
            <div className="md:col-span-4"><Label label="Venue"><input className="field" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="e.g. Dasharath Stadium" /></Label></div>
            <div className="flex items-end md:col-span-2"><Btn kind="dark" className="w-full">Add match</Btn></div>
          </form>
        </Card>
      )}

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
