"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Label, useToast } from "@/components/admin/ui";
import type { AComp } from "@/lib/admin-types";

type Settings = { table: { competition: string; block: string }; scorers: { competition: string; scope: "season" | "alltime" } };

// HOMEPAGE — choose which table and which top scorers the homepage features
export default function HomepageSettings() {
  const toast = useToast();
  const [comps, setComps] = useState<AComp[]>([]);
  const [s, setS] = useState<Settings>({ table: { competition: "", block: "" }, scorers: { competition: "", scope: "season" } });
  const [blocks, setBlocks] = useState<string[]>([]);

  useEffect(() => {
    supabase.from("competitions").select("*").eq("is_active", true).order("sort_order").then(({ data }) => setComps((data ?? []) as AComp[]));
    supabase.from("site_settings").select("value").eq("key", "homepage").maybeSingle().then(({ data }) => {
      if (data?.value) setS((cur) => ({ table: { ...cur.table, ...data.value.table }, scorers: { ...cur.scorers, ...data.value.scorers } }));
    });
  }, []);

  // The tables available in the chosen competition: league stages and each group
  useEffect(() => {
    const comp = comps.find((c) => c.slug === s.table.competition);
    if (!comp) { setBlocks([]); return; }
    (async () => {
      const { data: season } = await supabase.from("seasons").select("id").eq("competition_id", comp.id).eq("is_current", true).limit(1).maybeSingle();
      if (!season) return setBlocks([]);
      const { data: st } = await supabase.from("stages").select("id, name, type, groups(name)").eq("season_id", season.id).order("sort_order");
      const list: string[] = [];
      for (const x of (st ?? []) as { name: string; type: string; groups: { name: string }[] }[]) {
        if (x.type === "league") list.push(x.name);
        if (x.type === "groups") x.groups.map((g) => g.name).sort().forEach((n) => list.push(n));
      }
      setBlocks(list);
    })();
  }, [s.table.competition, comps]);

  async function save() {
    const { error } = await supabase.from("site_settings").upsert({ key: "homepage", value: s, updated_at: new Date().toISOString() });
    toast.show(error ? error.message : "Homepage updated", !error);
  }

  return (
    <>
      <AdminTitle title="Homepage">
        <Btn kind="primary" onClick={save}>Save</Btn>
      </AdminTitle>
      <div className="grid max-w-4xl gap-4 md:grid-cols-2">
        <Card title="Featured table">
          <div className="space-y-4">
            <Label label="Competition">
              <select className="field" value={s.table.competition} onChange={(e) => setS({ ...s, table: { competition: e.target.value, block: "" } })}>
                <option value="">Main league (automatic)</option>
                {comps.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </Label>
            <Label label="Which table" hint="For group competitions, pick the group to feature.">
              <select className="field" value={s.table.block} onChange={(e) => setS({ ...s, table: { ...s.table, block: e.target.value } })} disabled={!blocks.length}>
                <option value="">First table</option>
                {blocks.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </Label>
          </div>
        </Card>
        <Card title="Top scorers">
          <div className="space-y-4">
            <Label label="Competition">
              <select className="field" value={s.scorers.competition} onChange={(e) => setS({ ...s, scorers: { ...s.scorers, competition: e.target.value } })}>
                <option value="">All competitions</option>
                {comps.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </Label>
            <Label label="Period">
              <select className="field" value={s.scorers.scope} onChange={(e) => setS({ ...s, scorers: { ...s.scorers, scope: e.target.value as "season" | "alltime" } })}>
                <option value="season">This season</option>
                <option value="alltime">All-time</option>
              </select>
            </Label>
          </div>
        </Card>
      </div>
      <p className="mt-4 text-sm text-ink-soft">Changes show on the homepage straight after saving.</p>
      {toast.node}
    </>
  );
}
