"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, ImageUpload, Label, Pill, Toggle, fromLocalInput, toLocalInput, useToast } from "@/components/admin/ui";

type Row = { id?: number; title: string; subtitle: string; starts_at: string | null; link_url: string; link_label: string; image_url: string | null; live_hours: number; is_active: boolean };
const EMPTY: Row = { title: "", subtitle: "", starts_at: null, link_url: "", link_label: "", image_url: null, live_hours: 3, is_active: true };

// COUNTDOWNS — player auction, season launch, the draw… shown on the homepage
export default function CountdownsAdmin() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [edit, setEdit] = useState<Row | null>(null);

  async function load() {
    const { data } = await supabase.from("countdowns").select("*").order("starts_at", { ascending: false });
    setRows((data ?? []).map((r) => ({ ...EMPTY, ...r, subtitle: r.subtitle ?? "", link_url: r.link_url ?? "", link_label: r.link_label ?? "" })));
  }
  useEffect(() => { load(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!edit?.starts_at) return toast.show("Pick the date and time", false);
    const row = {
      title: edit.title.trim(), subtitle: edit.subtitle || null, starts_at: edit.starts_at,
      link_url: edit.link_url || null, link_label: edit.link_label || null, image_url: edit.image_url,
      live_hours: edit.live_hours, is_active: edit.is_active,
    };
    const { error } = edit.id ? await supabase.from("countdowns").update(row).eq("id", edit.id) : await supabase.from("countdowns").insert(row);
    if (error) return toast.show(error.message, false);
    toast.show("Countdown saved");
    setEdit(null);
    load();
  }

  async function remove(r: Row) {
    if (!r.id || !confirm(`Delete "${r.title}"?`)) return;
    await supabase.from("countdowns").delete().eq("id", r.id);
    setEdit(null);
    load();
  }

  const now = Date.now();
  const state = (r: Row) => {
    const t = new Date(r.starts_at ?? 0).getTime();
    if (!r.is_active) return <Pill text="Hidden" />;
    if (t > now) return <Pill text="Counting down" tone="green" />;
    if (t + r.live_hours * 3600_000 > now) return <Pill text="Happening now" tone="red" />;
    return <Pill text="Finished" />;
  };

  return (
    <>
      <AdminTitle title="Countdowns">
        <Btn kind="primary" onClick={() => setEdit({ ...EMPTY })}>+ New countdown</Btn>
      </AdminTitle>
      <p className="-mt-4 mb-5 text-sm text-ink-soft">Shown at the top of the homepage. The soonest one appears first; up to 3 show together if they&apos;re within 7 days.</p>

      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <Card>
          {rows.length === 0 && <p className="text-ink-soft">No countdowns yet.</p>}
          <div className="divide-y divide-line">
            {rows.map((r) => (
              <button key={r.id} onClick={() => setEdit(r)} className="flex w-full flex-wrap items-center gap-3 py-3 text-left hover:opacity-80">
                <span className="min-w-[200px] flex-1">
                  <span className="block font-semibold">{r.title}</span>
                  <span className="text-sm text-ink-soft">{r.starts_at && new Date(r.starts_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                </span>
                {state(r)}
              </button>
            ))}
          </div>
        </Card>

        {edit && (
          <Card title={edit.id ? "Edit countdown" : "New countdown"}>
            <form onSubmit={save} className="space-y-4">
              <Label label="Title"><input className="field" required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="NFL Player Auction" /></Label>
              <Label label="Small line above the title (optional)"><input className="field" value={edit.subtitle} onChange={(e) => setEdit({ ...edit, subtitle: e.target.value })} placeholder="Live from Kathmandu" /></Label>
              <Label label="Date & time (Nepal time)">
                <input className="field" type="datetime-local" required value={toLocalInput(edit.starts_at)} onChange={(e) => setEdit({ ...edit, starts_at: fromLocalInput(e.target.value) })} />
              </Label>
              <Label label='Show "Happening now" for (hours after it starts)' hint="0 = disappear as soon as it starts">
                <input className="field" type="number" min={0} max={72} value={edit.live_hours} onChange={(e) => setEdit({ ...edit, live_hours: Number(e.target.value) })} />
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <Label label="Button link (optional)"><input className="field" value={edit.link_url} onChange={(e) => setEdit({ ...edit, link_url: e.target.value })} placeholder="/news/auction-preview" /></Label>
                <Label label="Button text"><input className="field" value={edit.link_label} onChange={(e) => setEdit({ ...edit, link_label: e.target.value })} placeholder="Read preview" /></Label>
              </div>
              <ImageUpload label="Background image (optional)" value={edit.image_url} onChange={(v) => setEdit({ ...edit, image_url: v })} folder="countdowns"
                guide={{ size: "1920 × 600 px", ratio: "16:5 wide banner", format: "JPG", weight: "2 MB", tip: "It's darkened behind the white numbers, so any photo works." }} />
              <Toggle label="Show on the homepage" value={edit.is_active} onChange={(v) => setEdit({ ...edit, is_active: v })} />
              <div className="flex justify-between">
                {edit.id ? <Btn type="button" kind="danger" onClick={() => remove(edit)}>Delete</Btn> : <span />}
                <div className="flex gap-2">
                  <Btn type="button" onClick={() => setEdit(null)}>Cancel</Btn>
                  <Btn kind="primary">Save</Btn>
                </div>
              </div>
            </form>
          </Card>
        )}
      </div>
      {toast.node}
    </>
  );
}
