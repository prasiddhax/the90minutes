"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import { AdminTitle, Btn, Card, ImageUpload, Label, useToast } from "@/components/admin/ui";

type Club = { name: string; short_name: string; slug: string; crest_url: string | null; founded: string; ground: string; city: string; coach: string; about: string; color: string; team_type: string; gender: string; country: string };
const EMPTY: Club = { name: "", short_name: "", slug: "", crest_url: null, founded: "", ground: "", city: "", coach: "", about: "", color: "", team_type: "club", gender: "men", country: "Nepal" };

export default function ClubEditorPage() {
  return <Suspense fallback={<p className="text-ink-soft">Loading…</p>}><ClubEditor /></Suspense>;
}

function ClubEditor() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const isNew = id === "new";
  const router = useRouter();
  const toast = useToast();
  const [c, setC] = useState<Club>({ ...EMPTY, team_type: search.get("type") === "national" ? "national" : "club" });

  useEffect(() => {
    if (isNew) return;
    supabase.from("clubs").select("*").eq("id", Number(id)).maybeSingle().then(({ data }) => {
      if (data) setC({ ...EMPTY, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, k === "crest_url" ? v : v == null ? "" : String(v)])) } as Club);
    });
  }, [id, isNew]);

  const set = (k: keyof Club, v: string | null) => setC((cur) => ({ ...cur, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const row = {
      name: c.name.trim(), short_name: c.short_name || null, slug: c.slug || slugify(c.name), crest_url: c.crest_url,
      founded: c.founded ? Number(c.founded) : null, ground: c.ground || null, city: c.city || null,
      coach: c.coach || null, about: c.about || null, color: c.color || null,
      team_type: c.team_type, gender: c.gender, country: c.country || null,
    };
    const { data, error } = isNew
      ? await supabase.from("clubs").insert(row).select("id").single()
      : await supabase.from("clubs").update(row).eq("id", Number(id)).select("id").single();
    if (error) return toast.show(error.message, false);
    toast.show("Club saved");
    if (isNew && data) router.replace(`/admin/clubs/${data.id}`);
  }

  async function remove() {
    if (!confirm(`Delete ${c.name}? Clubs that already have matches can't be deleted.`)) return;
    const { error } = await supabase.from("clubs").delete().eq("id", Number(id));
    if (error) return toast.show("Can't delete — this club has matches. Edit it instead.", false);
    router.replace("/admin/clubs");
  }

  return (
    <>
      <AdminTitle title={isNew ? (c.team_type === "national" ? "Add national team" : "Add club") : `Edit ${c.team_type === "national" ? "national team" : "club"}`}>
        {!isNew && c.team_type === "club" && <Link href={`/clubs/${c.slug}`} target="_blank"><Btn>View ↗</Btn></Link>}
        {!isNew && <Link href={`/admin/players?club=${id}`}><Btn>Squad</Btn></Link>}
      </AdminTitle>
      <form onSubmit={save} className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Label label="Club name"><input className="field" required value={c.name} onChange={(e) => { set("name", e.target.value); if (isNew) set("slug", slugify(e.target.value)); }} /></Label>
            <Label label="Type">
              <select className="field" value={c.team_type} onChange={(e) => set("team_type", e.target.value)}>
                <option value="club">Club</option><option value="national">National team</option>
              </select>
            </Label>
            <Label label="Men or women">
              <select className="field" value={c.gender} onChange={(e) => set("gender", e.target.value)}>
                <option value="men">Men</option><option value="women">Women</option>
              </select>
            </Label>
            <Label label="Country" hint="Nepali clubs show on the Clubs page; Nepal national teams power the Nepal section.">
              <input className="field" value={c.country} onChange={(e) => set("country", e.target.value)} />
            </Label>
            <Label label="Short name (for tables)"><input className="field" value={c.short_name} onChange={(e) => set("short_name", e.target.value)} /></Label>
            <Label label="Founded"><input className="field" type="number" value={c.founded} onChange={(e) => set("founded", e.target.value)} placeholder="YYYY" /></Label>
            <Label label="Home ground"><input className="field" value={c.ground} onChange={(e) => set("ground", e.target.value)} /></Label>
            <Label label="City"><input className="field" value={c.city} onChange={(e) => set("city", e.target.value)} /></Label>
            <Label label="Head coach"><input className="field" value={c.coach} onChange={(e) => set("coach", e.target.value)} /></Label>
            <div className="md:col-span-2"><Label label="About the club"><textarea className="field" rows={6} value={c.about} onChange={(e) => set("about", e.target.value)} /></Label></div>
            <Label label="Web address" hint={`/clubs/${c.slug || "…"}`}><input className="field" value={c.slug} onChange={(e) => set("slug", slugify(e.target.value))} /></Label>
          </div>
          <div className="mt-5 flex justify-between">
            {!isNew ? <Btn type="button" kind="danger" onClick={remove}>Delete club</Btn> : <span />}
            <Btn kind="primary">Save club</Btn>
          </div>
        </Card>
        <Card title="Crest">
          <ImageUpload label="Transparent PNG or SVG works best" guide={{ size: "512 × 512 px", ratio: "1:1 square", format: "PNG with transparent background, or SVG", weight: "500 KB", tip: "No white box around the crest — it sits on white and dark backgrounds." }} value={c.crest_url} onChange={(v) => set("crest_url", v)} folder="crests" keepPng maxSize={512} />
          <p className="mt-3 text-xs text-ink-soft">Get permission from the club or league before using its logo.</p>
        </Card>
      </form>
      {toast.node}
    </>
  );
}
