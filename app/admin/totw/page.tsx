"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { FORMATIONS, slotLabel } from "@/lib/hub";
import { AdminTitle, Btn, Card, Label, Pill, Toggle, useToast } from "@/components/admin/ui";

type Comp = { id: number; name: string };
type Season = { id: number; name: string; is_current: boolean };
type Player = { id: number; name: string; position: string | null; club_id: number | null; club: { name: string } | null };
type Row = { id: number; title: string; formation: string; star_id: number | null; note: string | null; published: boolean; slots: { slot: number; player_id: number }[] };

const blank = { id: 0, title: "", formation: "4-3-3", star_id: null as number | null, note: "", published: false, picks: {} as Record<number, number> };
const POS: Record<string, string> = { GK: "Goalkeeper", DEF: "Defender", MID: "Midfielder", FWD: "Forward" };

// TEAM OF THE WEEK — pick 11 players after each matchweek
export default function TotwAdmin() {
  const toast = useToast();
  const [comps, setComps] = useState<Comp[]>([]);
  const [compId, setCompId] = useState(0);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [seasonId, setSeasonId] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [teamIds, setTeamIds] = useState<Set<number>>(new Set());
  const [edit, setEdit] = useState<typeof blank | null>(null);
  const [onlyComp, setOnlyComp] = useState(true);

  useEffect(() => {
    supabase.from("competitions").select("id, name").order("sort_order").then(({ data }) => {
      const list = (data ?? []) as Comp[];
      setComps(list);
      if (list[0]) setCompId(list[0].id);
    });
    supabase.from("players").select("id, name, position, club_id, club:clubs!players_club_id_fkey(name)").order("name").limit(3000)
      .then(({ data }) => setPlayers((data ?? []) as unknown as Player[]));
  }, []);

  useEffect(() => {
    if (!compId) return;
    supabase.from("seasons").select("id, name, is_current").eq("competition_id", compId).order("id", { ascending: false }).then(({ data }) => {
      const list = (data ?? []) as Season[];
      setSeasons(list);
      setSeasonId((list.find((s) => s.is_current) ?? list[0])?.id ?? 0);
    });
  }, [compId]);

  const load = useCallback(async () => {
    if (!seasonId) return setRows([]);
    const [t, m, ct] = await Promise.all([
      supabase.from("totw").select("id, title, formation, star_id, note, published, slots:totw_slots(slot, player_id)").eq("season_id", seasonId).order("created_at", { ascending: false }),
      supabase.from("matches").select("home_club_id, away_club_id").eq("season_id", seasonId),
      supabase.from("competition_teams").select("team_id").eq("season_id", seasonId),
    ]);
    if (t.error) toast.show(t.error.message, false);
    setRows((t.data ?? []) as Row[]);
    const ids = new Set<number>();
    for (const r of m.data ?? []) { ids.add(r.home_club_id); ids.add(r.away_club_id); }
    for (const r of ct.data ?? []) ids.add(r.team_id);
    setTeamIds(ids);
  }, [seasonId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const pool = useMemo(() => (onlyComp && teamIds.size ? players.filter((p) => p.club_id && teamIds.has(p.club_id)) : players), [players, teamIds, onlyComp]);
  const nameOf = (id: number | null) => players.find((p) => p.id === id)?.name ?? "";

  function startEdit(r: Row) {
    setEdit({ id: r.id, title: r.title, formation: r.formation, star_id: r.star_id, note: r.note ?? "", published: r.published, picks: Object.fromEntries(r.slots.map((s) => [s.slot, s.player_id])) });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    const picked = Object.values(edit.picks).filter(Boolean);
    if (new Set(picked).size !== picked.length) return toast.show("The same player is picked twice", false);
    if (edit.published && picked.length < 11) return toast.show(`Pick all 11 players before publishing (${picked.length}/11)`, false);
    const row = { season_id: seasonId, title: edit.title.trim(), formation: edit.formation, star_id: edit.star_id, note: edit.note || null, published: edit.published };
    let id = edit.id;
    if (id) {
      const { error } = await supabase.from("totw").update(row).eq("id", id);
      if (error) return toast.show(error.message, false);
    } else {
      const { data, error } = await supabase.from("totw").insert(row).select("id").single();
      if (error) return toast.show(error.message, false);
      id = data.id;
    }
    await supabase.from("totw_slots").delete().eq("totw_id", id);
    const slots = Object.entries(edit.picks).filter(([, p]) => p).map(([slot, player_id]) => ({ totw_id: id, slot: Number(slot), player_id }));
    if (slots.length) {
      const { error } = await supabase.from("totw_slots").insert(slots);
      if (error) return toast.show(error.message, false);
    }
    toast.show(edit.published ? "Published — it's on the hub page" : "Saved as draft");
    setEdit(null);
    load();
  }

  async function remove() {
    if (!edit?.id || !confirm(`Delete ${edit.title}?`)) return;
    await supabase.from("totw").delete().eq("id", edit.id);
    setEdit(null);
    load();
  }

  // Slots grouped by line: GK, then defence → attack
  const lines: number[][] = [];
  if (edit) {
    lines.push([0]);
    let n = 1;
    for (const c of FORMATIONS[edit.formation] ?? FORMATIONS["4-3-3"]) lines.push(Array.from({ length: c }, () => n++));
  }

  return (
    <>
      <AdminTitle title="Team of the Week">
        {seasonId > 0 && <Btn kind="primary" onClick={() => setEdit({ ...blank, title: `Matchweek ${rows.length + 1}` })}>+ New week</Btn>}
      </AdminTitle>

      <div className="mb-4 flex flex-wrap gap-3">
        <select className="field w-auto" value={compId} onChange={(e) => { setCompId(Number(e.target.value)); setEdit(null); }}>
          {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="field w-auto" value={seasonId} onChange={(e) => { setSeasonId(Number(e.target.value)); setEdit(null); }}>
          {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}{s.is_current ? " (current)" : ""}</option>)}
        </select>
      </div>

      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <Card className="h-fit">
          {rows.length === 0 && <p className="text-ink-soft">No weeks yet.</p>}
          <div className="divide-y divide-line">
            {rows.map((r) => (
              <button key={r.id} onClick={() => startEdit(r)} className="flex w-full items-center gap-2 py-2.5 text-left hover:opacity-80">
                <span className="flex-1 font-semibold">{r.title}</span>
                <span className="text-sm text-ink-soft">{r.formation}</span>
                <Pill text={r.published ? "Live" : "Draft"} tone={r.published ? "green" : "grey"} />
              </button>
            ))}
          </div>
        </Card>

        {edit && (
          <Card title={edit.id ? `Edit ${edit.title}` : "New Team of the Week"}>
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <Label label="Title"><input className="field" required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Label>
                <Label label="Formation">
                  <select className="field" value={edit.formation} onChange={(e) => setEdit({ ...edit, formation: e.target.value, picks: {} })}>
                    {Object.keys(FORMATIONS).map((f) => <option key={f}>{f}</option>)}
                  </select>
                </Label>
              </div>
              <Toggle label="Only show players from clubs in this competition" value={onlyComp} onChange={setOnlyComp} />

              <div className="space-y-3">
                {[...lines].reverse().map((line) => {
                  const want = POS[slotLabel(edit.formation, line[0])];
                  const sorted = [...pool].sort((a, b) => Number(b.position === want) - Number(a.position === want) || a.name.localeCompare(b.name));
                  return (
                    <div key={line[0]}>
                      <p className="mb-1 label-caps text-ink-soft">{want}s</p>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {line.map((slot) => (
                          <select key={slot} className="field" value={edit.picks[slot] ?? ""} onChange={(e) => setEdit({ ...edit, picks: { ...edit.picks, [slot]: Number(e.target.value) } })}>
                            <option value="">— {slotLabel(edit.formation, slot)} —</option>
                            {sorted.map((p) => <option key={p.id} value={p.id}>{p.name}{p.club ? ` · ${p.club.name}` : ""}{p.position && p.position !== want ? ` (${p.position})` : ""}</option>)}
                          </select>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <Label label="★ Player of the week">
                <select className="field" value={edit.star_id ?? ""} onChange={(e) => setEdit({ ...edit, star_id: e.target.value ? Number(e.target.value) : null })}>
                  <option value="">— None —</option>
                  {Object.values(edit.picks).filter(Boolean).map((pid) => <option key={pid} value={pid}>{nameOf(pid)}</option>)}
                </select>
              </Label>
              <Label label="Short note (optional)"><textarea className="field h-20" value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} placeholder="Two clean sheets and a last-minute winner…" /></Label>
              <Toggle label="Publish on the website" value={edit.published} onChange={(v) => setEdit({ ...edit, published: v })} />
              <div className="flex justify-between">
                {edit.id ? <Btn type="button" kind="danger" onClick={remove}>Delete</Btn> : <span />}
                <Btn kind="dark">Save</Btn>
              </div>
            </form>
          </Card>
        )}
      </div>
      {toast.node}
    </>
  );
}
