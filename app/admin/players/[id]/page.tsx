"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import { AdminTitle, Btn, Card, ImageUpload, Label, useToast } from "@/components/admin/ui";

type P = { name: string; slug: string; club_id: string; number: string; position: string; photo_url: string | null; birth_date: string; nationality: string; height_cm: string; foot: string };
const EMPTY: P = { name: "", slug: "", club_id: "", number: "", position: "", photo_url: null, birth_date: "", nationality: "Nepal", height_cm: "", foot: "" };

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

  useEffect(() => {
    supabase.from("clubs").select("id, name").order("name").then(({ data }) => setClubs(data ?? []));
    if (isNew) return;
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
    toast.show("Player saved");
    if (addAnother) setP({ ...EMPTY, club_id: p.club_id });
    else if (isNew && data) router.replace(`/admin/players/${data.id}`);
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
            <Label label="Preferred foot">
              <select className="field" value={p.foot} onChange={(e) => set("foot", e.target.value)}>
                <option value="">—</option><option>Right</option><option>Left</option><option>Both</option>
              </select>
            </Label>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            {!isNew ? <Btn type="button" kind="danger" onClick={remove}>Delete player</Btn> : <span />}
            <div className="flex gap-2">
              {isNew && <Btn type="button" onClick={(e) => save(e as unknown as React.FormEvent, true)}>Save & add another</Btn>}
              <Btn kind="primary">Save player</Btn>
            </div>
          </div>
        </Card>
        <Card title="Photo">
          <ImageUpload label="Portrait photo" value={p.photo_url} onChange={(v) => set("photo_url", v)} folder="players" maxSize={800} />
        </Card>
      </form>
      {toast.node}
    </>
  );
}
