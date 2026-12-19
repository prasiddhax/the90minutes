"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import { AdminTitle, Btn, Card, ImageUpload, Label, Pill, Toggle, useToast } from "@/components/admin/ui";

const CATEGORIES = ["Match report", "News", "Transfers", "Preview", "Analysis", "Interview", "Nepal national team", "Women's football"];

type Draft = {
  title: string; slug: string; standfirst: string; body: string; category: string;
  cover_url: string | null; cover_credit: string; youtube_url: string;
  status: "draft" | "published"; featured: boolean; published_at: string | null; competition_id: number | string | null;
};
const EMPTY: Draft = { title: "", slug: "", standfirst: "", body: "", category: "News", cover_url: null, cover_credit: "", youtube_url: "", status: "draft", featured: false, published_at: null, competition_id: "" };

export default function ArticleEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const router = useRouter();
  const toast = useToast();
  const [a, setA] = useState<Draft>(EMPTY);
  const [comps, setComps] = useState<{ id: number; name: string }[]>([]);
  useEffect(() => { supabase.from("competitions").select("id, name").order("sort_order").then(({ data }) => setComps(data ?? [])); }, []);
  const [clubs, setClubs] = useState<{ id: number; name: string }[]>([]);
  const [tagged, setTagged] = useState<number[]>([]);
  const [clubFilter, setClubFilter] = useState("");
  useEffect(() => {
    supabase.from("clubs").select("id, name").order("name").then(({ data }) => setClubs(data ?? []));
    if (!isNew) supabase.from("article_clubs").select("club_id").eq("article_id", Number(id)).then(({ data }) => setTagged((data ?? []).map((r) => r.club_id as number)));
  }, [id, isNew]);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    supabase.from("articles").select("*").eq("id", Number(id)).maybeSingle().then(({ data }) => {
      if (data) setA({ ...EMPTY, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? (k === "cover_url" || k === "published_at" ? null : "")])) } as Draft);
    });
  }, [id, isNew]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setA((cur) => ({ ...cur, [k]: v }));

  async function save(publish?: boolean) {
    if (!a.title.trim()) return toast.show("Add a headline first", false);
    setSaving(true);
    const status = publish === undefined ? a.status : publish ? "published" : "draft";
    const row = {
      title: a.title.trim(),
      slug: a.slug || slugify(a.title),
      standfirst: a.standfirst || null,
      body: a.body || null,
      category: a.category || "News",
      cover_url: a.cover_url,
      cover_credit: a.cover_credit || null,
      youtube_url: a.youtube_url || null,
      featured: a.featured,
      competition_id: a.competition_id ? Number(a.competition_id) : null,
      status,
      published_at: status === "published" ? a.published_at ?? new Date().toISOString() : a.published_at,
    };

    // Only one featured story at a time
    if (row.featured) await supabase.from("articles").update({ featured: false }).eq("featured", true);

    const { data, error } = isNew
      ? await supabase.from("articles").insert(row).select("id").single()
      : await supabase.from("articles").update(row).eq("id", Number(id)).select("id").single();

    if (!error && data) {
      await supabase.from("article_clubs").delete().eq("article_id", data.id);
      if (tagged.length) await supabase.from("article_clubs").insert(tagged.map((club_id) => ({ article_id: data.id, club_id })));
    }
    setSaving(false);
    if (error) return toast.show(error.code === "23505" ? "That web address (slug) is already used — change it." : error.message, false);
    setA({ ...a, ...row, standfirst: row.standfirst ?? "", body: row.body ?? "", cover_credit: row.cover_credit ?? "", youtube_url: row.youtube_url ?? "" });
    toast.show(status === "published" ? "Published ✓" : "Saved as draft");
    if (isNew && data) router.replace(`/admin/news/${data.id}`);
  }

  async function remove() {
    if (!confirm("Delete this article for good?")) return;
    await supabase.from("articles").delete().eq("id", Number(id));
    router.replace("/admin/news");
  }

  return (
    <>
      <AdminTitle title={isNew ? "New article" : "Edit article"}>
        {!isNew && a.status === "published" && <Link href={`/news/${a.slug}`} target="_blank"><Btn>View ↗</Btn></Link>}
        <Btn onClick={() => save(false)} disabled={saving}>Save draft</Btn>
        <Btn kind="primary" onClick={() => save(true)} disabled={saving}>{a.status === "published" ? "Update" : "Publish"}</Btn>
      </AdminTitle>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card>
          <div className="space-y-4">
            <Label label="Headline">
              <input className="field text-lg font-semibold" value={a.title} onChange={(e) => { set("title", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} />
            </Label>
            <Label label="Web address" hint={`the90minutes.com/news/${a.slug || "…"}`}>
              <input className="field" value={a.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
            </Label>
            <Label label="Standfirst (short intro under the headline)">
              <textarea className="field" rows={2} value={a.standfirst} onChange={(e) => set("standfirst", e.target.value)} />
            </Label>
            <Label label="Story">
              <textarea className="field min-h-[420px] font-[inherit] leading-7" value={a.body} onChange={(e) => set("body", e.target.value)} placeholder="Write the story here…" />
            </Label>
            <div className="rounded-md bg-page p-3 text-xs leading-6 text-ink-soft">
              <b>Formatting:</b> leave a blank line between paragraphs ·
              start a line with <code>## </code> for a sub-heading ·
              <code>&gt; </code> for a pull quote ·
              <code>- </code> for bullet points ·
              <code>**bold**</code> ·
              paste a YouTube link on its own line to embed the video.
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Publishing">
            <div className="space-y-4">
              <div className="flex items-center justify-between"><span className="text-ink-soft">Status</span><Pill text={a.status === "published" ? "Published" : "Draft"} tone={a.status === "published" ? "green" : "grey"} /></div>
              <Label label="Category">
                <input className="field" list="cats" value={a.category} onChange={(e) => set("category", e.target.value)} />
                <datalist id="cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
              </Label>
              <Label label="Competition" hint="Shows this story on that competition's hub page">
                <select className="field" value={a.competition_id ?? ""} onChange={(e) => set("competition_id", e.target.value)}>
                  <option value="">— None —</option>
                  {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Label>
              <Label label="Clubs in this story" hint="Shows the story on those clubs' pages">
                <div>
                  {tagged.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {tagged.map((cid) => (
                        <button key={cid} type="button" onClick={() => setTagged(tagged.filter((x) => x !== cid))} className="rounded-full bg-ink px-2.5 py-1 text-xs text-white">{clubs.find((c) => c.id === cid)?.name} ✕</button>
                      ))}
                    </div>
                  )}
                  <input className="field" placeholder="Type to find a club…" value={clubFilter} onChange={(e) => setClubFilter(e.target.value)} />
                  {clubFilter && (
                    <div className="mt-1 max-h-40 overflow-y-auto rounded-md border border-line bg-surface">
                      {clubs.filter((c) => !tagged.includes(c.id) && c.name.toLowerCase().includes(clubFilter.toLowerCase())).slice(0, 8).map((c) => (
                        <button key={c.id} type="button" onClick={() => { setTagged([...tagged, c.id]); setClubFilter(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-page">{c.name}</button>
                      ))}
                    </div>
                  )}
                </div>
              </Label>
              <Toggle label="Top story on homepage" value={a.featured} onChange={(v) => set("featured", v)} />
              {a.status === "published" && <Btn className="w-full" onClick={() => save(false)}>Unpublish</Btn>}
            </div>
          </Card>
          <Card title="Media">
            <div className="space-y-4">
              <ImageUpload label="Cover photo" guide={{ size: "1600 × 900 px", ratio: "16:9 landscape", format: "JPG", weight: "2 MB", tip: "Keep faces and the ball away from the edges — the photo is cropped on phones. Shrunk automatically on upload." }} value={a.cover_url} onChange={(v) => set("cover_url", v)} folder="articles" />
              <Label label="Photo credit"><input className="field" value={a.cover_credit} onChange={(e) => set("cover_credit", e.target.value)} placeholder="Photo: Name" /></Label>
              <Label label="Video (YouTube link, optional)"><input className="field" value={a.youtube_url} onChange={(e) => set("youtube_url", e.target.value)} /></Label>
            </div>
          </Card>
          {!isNew && <Btn kind="danger" className="w-full" onClick={remove}>Delete article</Btn>}
        </div>
      </div>
      {toast.node}
    </>
  );
}
