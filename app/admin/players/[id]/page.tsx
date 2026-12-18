"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import { AdminTitle, Btn, Card, ImageUpload, Label, useToast } from "@/components/admin/ui";

type P = { name: string; slug: string; club_id: string; number: string; position: string; photo_url: string | null; birth_date: string; nationality: string; height_cm: string; foot: string; bio: string; gender: string };
const EMPTY: P = { name: "", slug: "", club_id: "", number: "", position: "", photo_url: null, birth_date: "", nationality: "Nepal", height_cm: "", foot: "", bio: "", gender: "men" };

type Career = { id?: number; team_name: string; competition: string; from_year: string; to_year: string; apps: string; goals: string; assists: string };
const NEW_CAREER: Career = { team_name: "", competition: "", from_year: "", to_year: "", apps: "0", goals: "0", assists: "0" };
type National = { id: number; name: string; gender: string; inSquad: boolean; number: string };

export default function PlayerEditorPage() {
  return <Suspense fallback={<p className="text-ink-soft">Loading…</p>}><PlayerEditor /></Suspense>;
}

function PlayerEditor() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const isNew = id === "new";
  const router = useRouter();
  const toast = useToast();
  const [p, setP] = useState<P>({ ...EMPTY, club_id: search.get("club") ?? "" });
  const [clubs, setClubs] = useState<{ id: number; name: string }[]>([]);
  const [career, setCareer] = useState<Career[]>([]);
  const [removedCareer, setRemovedCareer] = useState<number[]>([]);
  const [national, setNational] = useState<National[]>([]);

  useEffect(() => {
    supabase.from("clubs").select("id, name").eq("team_type", "club").order("name").then(({ data }) => setClubs(data ?? []));
    // Nepal national teams, and whether this player is in each squad
    (async () => {
      const { data: teams } = await supabase.from("clubs").select("id, name, gender").eq("team_type", "national").eq("country", "Nepal").order("id");
      const { data: links } = isNew ? { data: [] } : await supabase.from("team_players").select("team_id, number").eq("player_id", Number(id)).eq("is_active", true);
      setNational((teams ?? []).map((t) => {
        const l = (links ?? []).find((x) => x.team_id === t.id);
        return { ...t, inSquad: !!l, number: l?.number ? String(l.number) : "" };
      }));
    })();
    if (isNew) return;
    supabase.from("player_career").select("*").eq("player_id", Number(id)).order("sort_order").then(({ data }) =>
      setCareer((data ?? []).map((c) => ({ id: c.id, team_name: c.team_name, competition: c.competition ?? "", from_year: c.from_year ? String(c.from_year) : "", to_year: c.to_year ? String(c.to_year) : "", apps: String(c.apps), goals: String(c.goals), assists: String(c.assists) }))));
    supabase.from("players").select("*").eq("id", Number(id)).maybeSingle().then(({ data }) => {
      if (data) setP({ ...EMPTY, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, k === "photo_url" ? v : v == null ? "" : String(v)])) } as P);
    });
  }, [id, isNew]);

  const set = (k: keyof P, v: string | null) => setP((cur) => ({ ...cur, [k]: v }));

  async function save(e: React.FormEvent, addAnother = false) {
    e.preventDefault();
    const row = {
      name: p.name.trim(),
      slug: p.slug || slugify(p.name),
      club_id: p.club_id ? Number(p.club_id) : null,
      number: p.number ? Number(p.number) : null,
      position: p.position || null,
      photo_url: p.photo_url,
      birth_date: p.birth_date || null,
      nationality: p.nationality || null,
      height_cm: p.height_cm ? Number(p.height_cm) : null,
      foot: p.foot || null,
      bio: p.bio || null,
      gender: p.gender,
    };
    const { data, error } = isNew
      ? await supabase.from("players").insert(row).select("id").single()
      : await supabase.from("players").update(row).eq("id", Number(id)).select("id").single();
    if (error) {
      // Two players with the same name: make the web address unique automatically
      if (error.code === "23505" && isNew) {
        set("slug", `${row.slug}-${Math.floor(Math.random() * 900 + 100)}`);
        return toast.show("Name already used — adjusted the web address, press save again.", false);
      }
      return toast.show(error.message, false);
    }
    const playerId = data!.id as number;
    await saveExtras(playerId);
    toast.show("Player saved");
    if (addAnother) { setP({ ...EMPTY, club_id: p.club_id }); setCareer([]); setNational(national.map((t) => ({ ...t, inSquad: false, number: "" }))); }
    else if (isNew && data) router.replace(`/admin/players/${data.id}`);
  }

  // Career history rows and national squad membership
  async function saveExtras(playerId: number) {
    if (removedCareer.length) await supabase.from("player_career").delete().in("id", removedCareer);
    setRemovedCareer([]);
    const rows = career.filter((c) => c.team_name.trim()).map((c, i) => ({
      ...(c.id ? { id: c.id } : {}),
      player_id: playerId,
      team_name: c.team_name.trim(),
      competition: c.competition || null,
      from_year: c.from_year ? Number(c.from_year) : null,
      to_year: c.to_year ? Number(c.to_year) : null,
      apps: Number(c.apps) || 0, goals: Number(c.goals) || 0, assists: Number(c.assists) || 0,
      sort_order: i,
    }));
    const existing = rows.filter((r) => "id" in r), fresh = rows.filter((r) => !("id" in r));
    if (existing.length) await supabase.from("player_career").upsert(existing);
    if (fresh.length) await supabase.from("player_career").insert(fresh);

    for (const t of national) {
      if (t.inSquad) await supabase.from("team_players").upsert({ team_id: t.id, player_id: playerId, number: t.number ? Number(t.number) : null, is_active: true });
      else await supabase.from("team_players").delete().eq("team_id", t.id).eq("player_id", playerId);
    }
  }

  async function remove() {
    if (!confirm(`Delete ${p.name}? Their goals and cards stay on match timelines without a name.`)) return;
    await supabase.from("match_events").update({ player_id: null }).eq("player_id", Number(id));
    await supabase.from("match_events").update({ assist_player_id: null }).eq("assist_player_id", Number(id));
    const { error } = await supabase.from("players").delete().eq("id", Number(id));
    if (error) return toast.show(error.message, false);
    router.replace("/admin/players");
  }

  return (
    <>
      <AdminTitle title={isNew ? "Add player" : "Edit player"}>
        {!isNew && <Link href={`/players/${p.slug}`} target="_blank"><Btn>View ↗</Btn></Link>}
      </AdminTitle>
      <form onSubmit={(e) => save(e)} className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Label label="Full name"><input className="field" required value={p.name} onChange={(e) => { set("name", e.target.value); if (isNew) set("slug", slugify(e.target.value)); }} /></Label>
            <Label label="Club">
              <select className="field" value={p.club_id} onChange={(e) => set("club_id", e.target.value)}>
                <option value="">No club</option>
                {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Label>
            <Label label="Shirt number"><input className="field" type="number" min={1} max={99} value={p.number} onChange={(e) => set("number", e.target.value)} /></Label>
            <Label label="Position">
              <select className="field" value={p.position} onChange={(e) => set("position", e.target.value)}>
                <option value="">—</option>
                {["Goalkeeper", "Defender", "Midfielder", "Forward"].map((x) => <option key={x}>{x}</option>)}
              </select>
            </Label>
            <Label label="Date of birth"><input className="field" type="date" value={p.birth_date} onChange={(e) => set("birth_date", e.target.value)} /></Label>
            <Label label="Nationality"><input className="field" value={p.nationality} onChange={(e) => set("nationality", e.target.value)} /></Label>
            <Label label="Height (cm)"><input className="field" type="number" value={p.height_cm} onChange={(e) => set("height_cm", e.target.value)} /></Label>
            <Label label="Men or women">
              <select className="field" value={p.gender} onChange={(e) => set("gender", e.target.value)}>
                <option value="men">Men</option><option value="women">Women</option>
              </select>
            </Label>
            <Label label="Preferred foot">
              <select className="field" value={p.foot} onChange={(e) => set("foot", e.target.value)}>
                <option value="">—</option><option>Right</option><option>Left</option><option>Both</option>
              </select>
            </Label>
            <div className="md:col-span-2">
              <Label label="Short bio" hint="2–4 sentences: playing style, where they came through, achievements.">
                <textarea className="field" rows={4} value={p.bio} onChange={(e) => set("bio", e.target.value)} />
              </Label>
            </div>
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <p className="mb-1 font-display text-xl font-semibold uppercase">Career history</p>
            <p className="mb-3 text-xs text-ink-soft">Former clubs and their numbers from BEFORE this site. All-time stats = these + everything recorded on the site.</p>
            <div className="space-y-2">
              {career.map((c, i) => {
                const upd = (k: keyof Career, v: string) => setCareer(career.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                return (
                  <div key={i} className="grid grid-cols-6 gap-2 rounded-md bg-page p-2 md:grid-cols-[2fr_1.5fr_70px_70px_60px_60px_60px_auto]">
                    <input className="field col-span-3 md:col-span-1" placeholder="Team (e.g. Machhindra FC)" value={c.team_name} onChange={(e) => upd("team_name", e.target.value)} />
                    <input className="field col-span-3 md:col-span-1" placeholder="Competition (optional)" value={c.competition} onChange={(e) => upd("competition", e.target.value)} />
                    <input className="field" placeholder="From" value={c.from_year} onChange={(e) => upd("from_year", e.target.value)} />
                    <input className="field" placeholder="To" value={c.to_year} onChange={(e) => upd("to_year", e.target.value)} />
                    <input className="field" title="Apps" placeholder="Apps" value={c.apps} onChange={(e) => upd("apps", e.target.value)} />
                    <input className="field" title="Goals" placeholder="Gls" value={c.goals} onChange={(e) => upd("goals", e.target.value)} />
                    <input className="field" title="Assists" placeholder="Ast" value={c.assists} onChange={(e) => upd("assists", e.target.value)} />
                    <button type="button" className="label-caps text-brand-dark" onClick={() => { if (c.id) setRemovedCareer([...removedCareer, c.id]); setCareer(career.filter((_, j) => j !== i)); }}>Remove</button>
                  </div>
                );
              })}
            </div>
            <Btn type="button" className="mt-2" onClick={() => setCareer([...career, NEW_CAREER])}>+ Add former team</Btn>
            <p className="mt-1 text-xs text-ink-soft">Columns: team · competition · from year · to year (empty = still there) · apps · goals · assists</p>
          </div>

          {national.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="mb-3 font-display text-xl font-semibold uppercase">National team</p>
              {national.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center gap-3 py-1.5">
                  <label className="flex flex-1 items-center gap-2">
                    <input type="checkbox" checked={t.inSquad} onChange={(e) => setNational(national.map((x) => (x.id === t.id ? { ...x, inSquad: e.target.checked } : x)))} />
                    In the {t.name} squad
                  </label>
                  {t.inSquad && <input className="field w-28" placeholder="Shirt no." value={t.number} onChange={(e) => setNational(national.map((x) => (x.id === t.id ? { ...x, number: e.target.value } : x)))} />}
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            {!isNew ? <Btn type="button" kind="danger" onClick={remove}>Delete player</Btn> : <span />}
            <div className="flex gap-2">
              {isNew && <Btn type="button" onClick={(e) => save(e as unknown as React.FormEvent, true)}>Save & add another</Btn>}
              <Btn kind="primary">Save player</Btn>
            </div>
          </div>
        </Card>
        <Card title="Photo">
          <ImageUpload label="Portrait photo" guide={{ size: "800 × 1000 px", ratio: "4:5 portrait", format: "JPG or PNG (cut-out PNG looks best)", weight: "2 MB", tip: "Head and shoulders, face centred, plain background." }} value={p.photo_url} onChange={(v) => set("photo_url", v)} folder="players" maxSize={1000} />
        </Card>
      </form>
      {toast.node}
    </>
  );
}
