"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import { AdminTitle, Btn, Card, ImageUpload, Label, useToast } from "@/components/admin/ui";

// Text fields are kept as strings in the form; photos as string | null
const TEXT = [
  "name", "short_name", "slug", "founded", "ground", "city", "coach", "about", "color", "team_type", "gender", "country",
  "nickname", "history", "coach_nationality", "coach_since", "owner_name", "owner_title", "marquee_player_id", "captain_id",
  "stadium_capacity", "stadium_map_url", "color2", "home_kit", "away_kit", "facebook", "instagram", "x_url", "tiktok", "youtube", "website",
] as const;
const PHOTOS = ["crest_url", "cover_url", "coach_photo", "owner_photo", "stadium_photo"] as const;
type Club = Record<(typeof TEXT)[number], string> & Record<(typeof PHOTOS)[number], string | null>;
const EMPTY = { ...Object.fromEntries(TEXT.map((k) => [k, ""])), ...Object.fromEntries(PHOTOS.map((k) => [k, null])), team_type: "club", gender: "men", country: "Nepal", owner_title: "Owner" } as Club;
const NUMBERS = ["founded", "coach_since", "stadium_capacity", "marquee_player_id", "captain_id"];

type Sponsor = { id?: number; name: string; role: string; logo_url: string | null; url: string };
type Honour = { id?: number; title: string; years: string; kind: string };
type SquadPlayer = { id: number; name: string; number: number | null };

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
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [honours, setHonours] = useState<Honour[]>([]);
  const [squad, setSquad] = useState<SquadPlayer[]>([]);

  const load = useCallback(async () => {
    if (isNew) return;
    const cid = Number(id);
    const [club, sp, ho, pl] = await Promise.all([
      supabase.from("clubs").select("*").eq("id", cid).maybeSingle(),
      supabase.from("club_sponsors").select("id, name, role, logo_url, url").eq("club_id", cid).order("sort_order"),
      supabase.from("club_honours").select("id, title, years, kind").eq("club_id", cid).order("sort_order"),
      supabase.from("players").select("id, name, number").eq("club_id", cid).order("number", { nullsFirst: false }),
    ]);
    if (club.data) {
      const d = club.data as Record<string, unknown>;
      setC({ ...EMPTY, ...Object.fromEntries(Object.entries(d).filter(([k]) => (TEXT as readonly string[]).includes(k) || (PHOTOS as readonly string[]).includes(k))
        .map(([k, v]) => [k, (PHOTOS as readonly string[]).includes(k) ? (v as string | null) : v == null ? "" : String(v)])) } as Club);
    }
    setSponsors(((sp.data ?? []) as Sponsor[]).map((s) => ({ ...s, role: s.role ?? "", url: s.url ?? "" })));
    setHonours(((ho.data ?? []) as Honour[]).map((h) => ({ ...h, years: h.years ?? "" })));
    setSquad((pl.data ?? []) as SquadPlayer[]);
  }, [id, isNew]);
  useEffect(() => { load(); }, [load]);

  const set = (k: keyof Club, v: string | null) => setC((cur) => ({ ...cur, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const row: Record<string, unknown> = {};
    for (const k of TEXT) {
      const v = (c[k] ?? "").trim();
      row[k] = NUMBERS.includes(k) ? (v ? Number(v) : null) : v || null;
    }
    for (const k of PHOTOS) row[k] = c[k];
    row.name = c.name.trim();
    row.slug = c.slug || slugify(c.name);
    row.team_type = c.team_type;
    row.gender = c.gender;

    const { data, error } = isNew
      ? await supabase.from("clubs").insert(row).select("id").single()
      : await supabase.from("clubs").update(row).eq("id", Number(id)).select("id").single();
    if (error) return toast.show(error.message.includes("column") ? `${error.message} — run supabase/09_club_pages.sql first` : error.message, false);
    const cid = data.id as number;

    // Sponsors & honours: replace the list
    await supabase.from("club_sponsors").delete().eq("club_id", cid);
    const sp = sponsors.filter((s) => s.name.trim()).map((s, i) => ({ club_id: cid, name: s.name.trim(), role: s.role || null, logo_url: s.logo_url, url: s.url || null, sort_order: i }));
    if (sp.length) await supabase.from("club_sponsors").insert(sp);
    await supabase.from("club_honours").delete().eq("club_id", cid);
    const ho = honours.filter((h) => h.title.trim()).map((h, i) => ({ club_id: cid, title: h.title.trim(), years: h.years || null, kind: h.kind, sort_order: i }));
    if (ho.length) await supabase.from("club_honours").insert(ho);

    toast.show("Club saved");
    if (isNew) router.replace(`/admin/clubs/${cid}`); else load();
  }

  async function remove() {
    if (!confirm(`Delete ${c.name}? Clubs that already have matches can't be deleted.`)) return;
    const { error } = await supabase.from("clubs").delete().eq("id", Number(id));
    if (error) return toast.show("Can't delete — this club has matches. Edit it instead.", false);
    router.replace("/admin/clubs");
  }

  const isClub = c.team_type === "club";
  const input = (k: keyof Club, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input className="field" value={(c[k] as string) ?? ""} onChange={(e) => set(k, e.target.value)} {...props} />
  );

  return (
    <>
      <AdminTitle title={isNew ? (isClub ? "Add club" : "Add national team") : `Edit ${isClub ? "club" : "national team"}`}>
        {!isNew && isClub && <Link href={`/clubs/${c.slug}`} target="_blank"><Btn>View ↗</Btn></Link>}
        {!isNew && <Link href={`/admin/players?club=${id}`}><Btn>Squad</Btn></Link>}
      </AdminTitle>
      <form onSubmit={save} className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card title="Basics">
            <div className="grid gap-4 md:grid-cols-2">
              <Label label="Club name"><input className="field" required value={c.name} onChange={(e) => { set("name", e.target.value); if (isNew) set("slug", slugify(e.target.value)); }} /></Label>
              <Label label="Nickname" hint="e.g. The Red Army">{input("nickname")}</Label>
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
              <Label label="Country" hint="Nepali clubs show on the Clubs page; Nepal national teams power the Nepal section.">{input("country")}</Label>
              <Label label="Short name (for tables)">{input("short_name")}</Label>
              <Label label="Founded">{input("founded", { type: "number", placeholder: "YYYY" })}</Label>
              <Label label="City">{input("city")}</Label>
              <div className="md:col-span-2"><Label label="About the club" hint="1–3 sentences. Shown at the top of 'The story of the club' and used by Google."><textarea className="field" rows={3} value={c.about} onChange={(e) => set("about", e.target.value)} /></Label></div>
              <div className="md:col-span-2"><Label label="Club history (optional)" hint="The longer story: founding, great seasons, famous players."><textarea className="field" rows={6} value={c.history} onChange={(e) => set("history", e.target.value)} /></Label></div>
              <Label label="Web address" hint={`/clubs/${c.slug || "…"}`}><input className="field" value={c.slug} onChange={(e) => set("slug", slugify(e.target.value))} /></Label>
            </div>
          </Card>

          <Card title="People">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <Label label="Head coach">{input("coach")}</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Label label="Nationality">{input("coach_nationality", { placeholder: "Nepal" })}</Label>
                  <Label label="Coach since">{input("coach_since", { type: "number", placeholder: "YYYY" })}</Label>
                </div>
                <ImageUpload label="Coach photo" guide={{ size: "800 × 800 px", ratio: "1:1 square", format: "JPG", weight: "300 KB", tip: "Head and shoulders, face centred — shown in a circle." }} value={c.coach_photo} onChange={(v) => set("coach_photo", v)} folder="people" />
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-[1fr_130px] gap-3">
                  <Label label="Owner / president / board director">{input("owner_name")}</Label>
                  <Label label="Title">
                    <select className="field" value={c.owner_title} onChange={(e) => set("owner_title", e.target.value)}>
                      {["Owner", "President", "Chairman", "Founder", "CEO", "Board director"].map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </Label>
                </div>
                <ImageUpload label="Owner photo" guide={{ size: "800 × 800 px", ratio: "1:1 square", format: "JPG", weight: "300 KB", tip: "Head and shoulders, face centred — shown in a circle." }} value={c.owner_photo} onChange={(v) => set("owner_photo", v)} folder="people" />
              </div>
            </div>
            {!isNew && (
              <div className="mt-5 grid gap-4 border-t border-line pt-4 md:grid-cols-2">
                <Label label="★ Marquee player" hint="Featured big on the club page — uses the player's own photo">
                  <select className="field" value={c.marquee_player_id} onChange={(e) => set("marquee_player_id", e.target.value)}>
                    <option value="">— None —</option>
                    {squad.map((p) => <option key={p.id} value={p.id}>{p.number ? `${p.number}. ` : ""}{p.name}</option>)}
                  </select>
                </Label>
                <Label label="Captain" hint="Gets a C badge in the squad list">
                  <select className="field" value={c.captain_id} onChange={(e) => set("captain_id", e.target.value)}>
                    <option value="">— None —</option>
                    {squad.map((p) => <option key={p.id} value={p.id}>{p.number ? `${p.number}. ` : ""}{p.name}</option>)}
                  </select>
                </Label>
                {squad.length === 0 && <p className="text-sm text-ink-soft md:col-span-2">Add players to this club first (Admin → Players) to choose a marquee player and captain.</p>}
              </div>
            )}
          </Card>

          <Card title="Backed by (sponsors)">
            <div className="space-y-3">
              {sponsors.map((s, i) => (
                <div key={i} className="grid gap-3 rounded-lg border border-line p-3 md:grid-cols-[1fr_1fr_1fr_auto]">
                  <Label label="Company name"><input className="field" value={s.name} onChange={(e) => setSponsors(sponsors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></Label>
                  <Label label="Role"><input className="field" value={s.role} onChange={(e) => setSponsors(sponsors.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} placeholder="Main partner / Kit sponsor" /></Label>
                  <Label label="Website (optional)"><input className="field" type="url" value={s.url} onChange={(e) => setSponsors(sponsors.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://" /></Label>
                  <button type="button" className="self-end pb-3 text-sm text-brand-dark hover:underline" onClick={() => setSponsors(sponsors.filter((_, j) => j !== i))}>Remove</button>
                  <div className="md:col-span-4">
                    <ImageUpload label="Logo (optional)" guide={{ size: "600 × 300 px", ratio: "2:1 wide", format: "Transparent PNG or SVG", weight: "200 KB", tip: "Logo only, no white box around it." }} value={s.logo_url} onChange={(v) => setSponsors(sponsors.map((x, j) => (j === i ? { ...x, logo_url: v } : x)))} folder="sponsors" keepPng maxSize={600} />
                  </div>
                </div>
              ))}
              <Btn type="button" onClick={() => setSponsors([...sponsors, { name: "", role: sponsors.length ? "Partner" : "Main partner", logo_url: null, url: "" }])}>+ Add sponsor</Btn>
            </div>
          </Card>

          <Card title="Honours">
            <p className="mb-3 text-sm text-ink-soft">Titles you set in <b>Admin → Competitions → Champions 🏆</b> are added automatically. Add older trophies here.</p>
            <div className="space-y-2">
              {honours.map((h, i) => (
                <div key={i} className="grid items-end gap-2 md:grid-cols-[2fr_1.4fr_130px_auto]">
                  <Label label="Trophy"><input className="field" value={h.title} onChange={(e) => setHonours(honours.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder="Martyrs Memorial A Division League" /></Label>
                  <Label label="Years"><input className="field" value={h.years} onChange={(e) => setHonours(honours.map((x, j) => (j === i ? { ...x, years: e.target.value } : x)))} placeholder="2015, 2018" /></Label>
                  <Label label="Type">
                    <select className="field" value={h.kind} onChange={(e) => setHonours(honours.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}>
                      <option value="title">🏆 League title</option><option value="cup">🏅 Cup</option><option value="runner-up">🥈 Runner-up</option>
                    </select>
                  </Label>
                  <button type="button" className="pb-3 text-sm text-brand-dark hover:underline" onClick={() => setHonours(honours.filter((_, j) => j !== i))}>Remove</button>
                </div>
              ))}
              <Btn type="button" onClick={() => setHonours([...honours, { title: "", years: "", kind: "title" }])}>+ Add trophy</Btn>
            </div>
          </Card>

          <Card title="Stadium">
            <div className="grid gap-4 md:grid-cols-2">
              <Label label="Stadium / home ground">{input("ground")}</Label>
              <Label label="Capacity">{input("stadium_capacity", { type: "number", placeholder: "15000" })}</Label>
              <div className="md:col-span-2"><Label label="Google Maps link (optional)">{input("stadium_map_url", { type: "url", placeholder: "https://maps.app.goo.gl/…" })}</Label></div>
              <div className="md:col-span-2"><ImageUpload label="Stadium photo" guide={{ size: "1600 × 700 px", ratio: "16:7 wide", format: "JPG", weight: "800 KB", tip: "A wide shot of the pitch and stands." }} value={c.stadium_photo} onChange={(v) => set("stadium_photo", v)} folder="stadiums" /></div>
            </div>
          </Card>

          <Card title="Socials">
            <div className="grid gap-4 md:grid-cols-2">
              <Label label="Facebook">{input("facebook", { type: "url", placeholder: "https://facebook.com/…" })}</Label>
              <Label label="Instagram">{input("instagram", { type: "url", placeholder: "https://instagram.com/…" })}</Label>
              <Label label="X (Twitter)">{input("x_url", { type: "url", placeholder: "https://x.com/…" })}</Label>
              <Label label="TikTok">{input("tiktok", { type: "url", placeholder: "https://tiktok.com/@…" })}</Label>
              <Label label="YouTube">{input("youtube", { type: "url", placeholder: "https://youtube.com/@…" })}</Label>
              <Label label="Website">{input("website", { type: "url", placeholder: "https://" })}</Label>
            </div>
          </Card>

          <div className="flex justify-between">
            {!isNew ? <Btn type="button" kind="danger" onClick={remove}>Delete club</Btn> : <span />}
            <Btn kind="primary" className="px-8">Save club</Btn>
          </div>
        </div>

        <div className="space-y-4">
          <Card title="Crest">
            <ImageUpload label="Transparent PNG or SVG works best" guide={{ size: "512 × 512 px", ratio: "1:1 square", format: "PNG with transparent background, or SVG", weight: "500 KB", tip: "No white box around the crest — it sits on white and dark backgrounds." }} value={c.crest_url} onChange={(v) => set("crest_url", v)} folder="crests" keepPng maxSize={512} />
            <p className="mt-3 text-xs text-ink-soft">Get permission from the club or league before using its logo.</p>
          </Card>
          <Card title="Cover photo">
            <ImageUpload label="Wide photo behind the club name" guide={{ size: "2400 × 900 px", ratio: "8:3 wide banner", format: "JPG", weight: "2 MB", tip: "Team photo, fans or stadium. The bottom is darkened for the name." }} value={c.cover_url} onChange={(v) => set("cover_url", v)} folder="covers" />
          </Card>
          <Card title="Colours & kits">
            <div className="space-y-3">
              {(["color", "color2"] as const).map((k, i) => (
                <Label key={k} label={i === 0 ? "Main colour" : "Second colour"}>
                  <div className="flex gap-2">
                    <input type="color" className="h-11 w-14 cursor-pointer rounded border border-line" value={c[k] || "#111111"} onChange={(e) => set(k, e.target.value)} />
                    <input className="field" value={c[k]} onChange={(e) => set(k, e.target.value)} placeholder="#C8102E" />
                  </div>
                </Label>
              ))}
              <Label label="Home kit">{input("home_kit", { placeholder: "Red shirt, white shorts, red socks" })}</Label>
              <Label label="Away kit">{input("away_kit", { placeholder: "White shirt, black shorts" })}</Label>
            </div>
          </Card>
        </div>
      </form>
      {toast.node}
    </>
  );
}
