"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import { AdminTitle, Btn, Card, ImageUpload, Label, Pill, Toggle, useToast } from "@/components/admin/ui";
import type { AComp, ASeason } from "@/lib/admin-types";
import StageBuilder from "@/components/admin/StageBuilder";
import SeasonTeams from "@/components/admin/SeasonTeams";

const EMPTY: Omit<AComp, "id"> = { name: "", slug: "", short_name: "", type: "league", gender: "men", sort_order: 100, is_active: true, logo_url: null, hub_slug: "", featured: false, brand_color: "", cover_url: null, intro: "" };
// Addresses already used by the site — a hub can't take these
const RESERVED = ["news", "fixtures", "table", "stats", "clubs", "players", "competitions", "nepal", "match", "search", "about", "advertise", "contact", "auction", "admin", "api"];

// COMPETITIONS — leagues, cups and internationals, each with its own seasons
export default function CompetitionsAdmin() {
  const toast = useToast();
  const [comps, setComps] = useState<AComp[]>([]);
  const [sel, setSel] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<Omit<AComp, "id">>(EMPTY);
  const [seasons, setSeasons] = useState<ASeason[]>([]);
  const [clubs, setClubs] = useState<{ id: number; name: string }[]>([]);
  useEffect(() => { supabase.from("clubs").select("id, name").order("name").then(({ data }) => setClubs(data ?? [])); }, []);

  async function load(select?: number) {
    const { data } = await supabase.from("competitions").select("*").order("sort_order").order("name");
    const list = (data ?? []) as AComp[];
    setComps(list);
    const id = select ?? (typeof sel === "number" ? sel : list[0]?.id);
    if (id) open(list.find((c) => c.id === id)!);
  }
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function open(c: AComp) {
    setSel(c.id);
    const { id: _id, ...rest } = c;
    setForm({ ...rest, short_name: rest.short_name ?? "", hub_slug: rest.hub_slug ?? "", brand_color: rest.brand_color ?? "", intro: rest.intro ?? "" });
    const { data } = await supabase.from("seasons").select("*").eq("competition_id", c.id).order("id", { ascending: false });
    setSeasons((data ?? []) as ASeason[]);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const hub = form.hub_slug ? slugify(form.hub_slug) : "";
    if (hub && RESERVED.includes(hub)) return toast.show(`"/${hub}" is already used by the site — pick another address`, false);
    const row = { ...form, slug: form.slug || slugify(form.name), short_name: form.short_name || null, hub_slug: hub || null, brand_color: form.brand_color || null, intro: form.intro || null };
    if (sel === "new") {
      const { data, error } = await supabase.from("competitions").insert(row).select("id").single();
      if (error) return toast.show(error.message, false);
      await supabase.from("seasons").insert({ competition_id: data.id, name: "2026/27", slug: "2026-27", is_current: true });
      toast.show("Competition added with a 2026/27 season");
      load(data.id);
    } else if (sel) {
      const { error } = await supabase.from("competitions").update(row).eq("id", sel);
      if (error) return toast.show(error.code === "23505" ? "Another competition already uses that hub address" : error.message, false);
      toast.show("Saved");
      load(sel);
    }
  }

  async function saveSeason(s: ASeason) {
    const { error } = await supabase.from("seasons").update({ name: s.name, starts_at: s.starts_at, champion_club_id: s.champion_club_id ?? null }).eq("id", s.id);
    toast.show(error ? error.message : "Season saved", !error);
  }

  async function makeCurrent(s: ASeason) {
    await supabase.from("seasons").update({ is_current: false }).eq("competition_id", s.competition_id);
    await supabase.from("seasons").update({ is_current: true }).eq("id", s.id);
    toast.show(`${s.name} is now the current season`);
    load(s.competition_id);
  }

  async function addSeason() {
    if (typeof sel !== "number") return;
    const name = prompt("Season name, e.g. 2027/28 or 2027");
    if (!name) return;
    const { error } = await supabase.from("seasons").insert({ competition_id: sel, name, slug: slugify(name), is_current: false });
    if (error) return toast.show(error.message, false);
    load(sel);
  }

  return (
    <>
      <AdminTitle title="Competitions">
        <Btn kind="primary" onClick={() => { setSel("new"); setForm(EMPTY); setSeasons([]); }}>+ Add competition</Btn>
      </AdminTitle>

      <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
        <Card className="h-fit !p-2">
          {comps.map((c) => (
            <button key={c.id} onClick={() => open(c)} className={`flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left ${sel === c.id ? "bg-page" : "hover:bg-page"}`}>
              <span className="flex-1 font-semibold">{c.name}</span>
              {!c.is_active && <Pill text="Hidden" />}
            </button>
          ))}
        </Card>

        {sel !== null && (
          <div className="space-y-4">
            <Card title={sel === "new" ? "New competition" : "Details"}>
              <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
                <Label label="Name"><input className="field" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, ...(sel === "new" ? { slug: slugify(e.target.value) } : {}) })} /></Label>
                <Label label="Short name (on match cards)"><input className="field" value={form.short_name ?? ""} onChange={(e) => setForm({ ...form, short_name: e.target.value })} placeholder="e.g. NFL" /></Label>
                <Label label="Type">
                  <select className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="league">League (has a table)</option>
                    <option value="cup">Cup (rounds / groups)</option>
                    <option value="international">International (national teams)</option>
                  </select>
                </Label>
                <Label label="Men or women">
                  <select className="field" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="men">Men</option><option value="women">Women</option>
                  </select>
                </Label>
                <Label label="Order in menus" hint="Lower numbers show first. The main league should be 1.">
                  <input className="field" type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
                </Label>
                <Label label="Web address" hint={`/competitions/${form.slug || "…"}`}>
                  <input className="field" value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} />
                </Label>
                <div className="md:col-span-2"><Toggle label="Show on the website" value={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} /></div>
                <div className="md:col-span-2 md:w-64"><ImageUpload label="Logo (optional)" guide={{ size: "512 × 512 px", ratio: "1:1 square", format: "PNG with transparent background, or SVG", weight: "500 KB" }} value={form.logo_url} onChange={(v) => setForm({ ...form, logo_url: v })} folder="competitions" keepPng maxSize={400} /></div>
                <div className="mt-2 border-t border-line pt-4 md:col-span-2">
                  <p className="font-display text-lg font-semibold uppercase">Competition hub page</p>
                  <p className="text-sm text-ink-soft">Its own page with everything about this competition — live scores, table, stats, Team of the Week, news.</p>
                </div>
                <Label label="Hub address" hint={form.hub_slug ? `the90minutes…/${slugify(form.hub_slug)}` : "Leave empty for no hub page"}>
                  <div className="flex items-center gap-1"><span className="text-ink-soft">/</span><input className="field" value={form.hub_slug ?? ""} onChange={(e) => setForm({ ...form, hub_slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} placeholder="nfl" /></div>
                </Label>
                <Label label="Brand colour" hint="Header colour on the hub page">
                  <div className="flex gap-2">
                    <input type="color" className="h-11 w-14 cursor-pointer rounded border border-line" value={form.brand_color || "#111111"} onChange={(e) => setForm({ ...form, brand_color: e.target.value })} />
                    <input className="field" value={form.brand_color ?? ""} onChange={(e) => setForm({ ...form, brand_color: e.target.value })} placeholder="#111111" />
                  </div>
                </Label>
                <div className="md:col-span-2"><Toggle label="★ Featured — highlighted button in the top menu + banner on the homepage (turn on while it's running)" value={!!form.featured} onChange={(v) => setForm({ ...form, featured: v })} /></div>
                <div className="md:col-span-2"><Label label="Short intro (optional)" hint="1–2 sentences shown under the name and used for Google"><textarea className="field h-20" value={form.intro ?? ""} onChange={(e) => setForm({ ...form, intro: e.target.value })} placeholder="Nepal's top flight returns with 10 clubs chasing the title…" /></Label></div>
                <div className="md:col-span-2"><ImageUpload label="Cover photo (optional)" guide={{ size: "2400 × 900 px", ratio: "8:3 wide banner", format: "JPG", weight: "2 MB", tip: "Stadium, crowd or trophy shot. The left side is darkened for the title, so keep the subject on the right." }} value={form.cover_url ?? null} onChange={(v) => setForm({ ...form, cover_url: v })} folder="competitions" /></div>
                <div className="flex justify-end md:col-span-2"><Btn kind="primary">Save</Btn></div>
              </form>
            </Card>

            {sel !== "new" && (
              <Card title="Seasons">
                <div className="divide-y divide-line">
                  {seasons.map((s) => (
                    <div key={s.id} className="grid items-end gap-3 py-3 md:grid-cols-[1fr_1fr_auto_auto]">
                      <Label label="Season"><input className="field" value={s.name} onChange={(e) => setSeasons(seasons.map((x) => x.id === s.id ? { ...x, name: e.target.value } : x))} /></Label>
                      <Label label="Champions 🏆">
                        <select className="field" value={s.champion_club_id ?? ""} onChange={(e) => setSeasons(seasons.map((x) => x.id === s.id ? { ...x, champion_club_id: e.target.value ? Number(e.target.value) : null } : x))}>
                          <option value="">— Not decided —</option>
                          {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </Label>
                      {s.is_current ? <Pill text="Current" tone="green" /> : <Btn type="button" onClick={() => makeCurrent(s)}>Make current</Btn>}
                      <Btn type="button" kind="dark" onClick={() => saveSeason(s)}>Save</Btn>
                    </div>
                  ))}
                </div>
                <Btn className="mt-3" onClick={addSeason}>+ Add season</Btn>
                <p className="mt-2 text-xs text-ink-soft">New matches are added to the current season. Old seasons keep their results and tables.</p>
              </Card>
            )}

            {sel !== "new" && seasons.find((x) => x.is_current) && (
              <SeasonTeams key={`t${seasons.find((x) => x.is_current)!.id}`} seasonId={seasons.find((x) => x.is_current)!.id} international={form.type === "international"} />
            )}

            {sel !== "new" && seasons.find((x) => x.is_current) && (
              <StageBuilder key={seasons.find((x) => x.is_current)!.id} seasonId={seasons.find((x) => x.is_current)!.id} seasonName={seasons.find((x) => x.is_current)!.name} />
            )}
          </div>
        )}
      </div>
      {toast.node}
    </>
  );
}
