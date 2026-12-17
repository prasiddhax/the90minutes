"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Label, fromLocalInput, toLocalInput, useToast } from "@/components/admin/ui";

type Season = { id: number; name: string; starts_at: string | null; is_current: boolean; competition_id: number };

export default function SeasonSettings() {
  const toast = useToast();
  const [season, setSeason] = useState<Season | null>(null);
  const [competition, setCompetition] = useState({ id: 0, name: "" });
  const [form, setForm] = useState({ name: "", starts: "" });

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("seasons").select("*").eq("is_current", true).order("id", { ascending: false }).limit(1).maybeSingle();
      if (!data) return;
      setSeason(data as Season);
      setForm({ name: data.name, starts: toLocalInput(data.starts_at) });
      const { data: comp } = await supabase.from("competitions").select("id, name").eq("id", data.competition_id).single();
      if (comp) setCompetition(comp);
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!season) return;
    const [a, b] = await Promise.all([
      supabase.from("seasons").update({ name: form.name, starts_at: fromLocalInput(form.starts) }).eq("id", season.id),
      supabase.from("competitions").update({ name: competition.name }).eq("id", competition.id),
    ]);
    if (a.error || b.error) return toast.show((a.error ?? b.error)!.message, false);
    toast.show("Saved");
  }

  async function newSeason() {
    if (!season) return;
    const name = prompt("Name of the new season, e.g. 2027/28");
    if (!name) return;
    const { error } = await supabase.from("seasons").insert({ competition_id: season.competition_id, name, slug: name.replace("/", "-"), is_current: true });
    if (error) return toast.show(error.message, false);
    await supabase.from("seasons").update({ is_current: false }).eq("id", season.id);
    location.reload();
  }

  return (
    <>
      <AdminTitle title="Season" />
      <div className="grid max-w-3xl gap-4">
        <Card title="Current season">
          <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
            <Label label="Competition name"><input className="field" value={competition.name} onChange={(e) => setCompetition({ ...competition, name: e.target.value })} /></Label>
            <Label label="Season"><input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Label>
            <Label label="Season kicks off (Nepal time)" hint="Drives the countdown on the homepage. It disappears automatically at this time.">
              <input className="field" type="datetime-local" value={form.starts} onChange={(e) => setForm({ ...form, starts: e.target.value })} />
            </Label>
            <div className="flex items-end justify-end"><Btn kind="primary">Save</Btn></div>
          </form>
        </Card>
        <Card title="Start a new season">
          <p className="mb-3 text-sm text-ink-soft">Creates a fresh season with an empty table. The old season&apos;s matches stay in the database.</p>
          <Btn onClick={newSeason}>+ New season</Btn>
        </Card>
      </div>
      {toast.node}
    </>
  );
}
