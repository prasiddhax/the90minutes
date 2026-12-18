"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/format";
import { lakhToRs, npr } from "@/lib/auction";
import { AdminTitle, Btn, Card, Label, Pill, fromLocalInput, useToast } from "@/components/admin/ui";

type Row = { id: number; name: string; slug: string; status: string; starts_at: string | null; purse: number };

// AUCTIONS — list + create
export default function AuctionsAdmin() {
  const toast = useToast();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState({ name: "", starts: "", purse: "", squad: "" });

  useEffect(() => {
    supabase.from("auctions").select("id, name, slug, status, starts_at, purse").order("created_at", { ascending: false }).then(({ data }) => setRows((data ?? []) as Row[]));
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    const { data, error } = await supabase.from("auctions").insert({
      name, slug: slugify(name), starts_at: fromLocalInput(form.starts),
      purse: form.purse ? lakhToRs(form.purse) : 0, max_squad: Number(form.squad) || 0,
    }).select("id").single();
    if (error) return toast.show(error.code === "23505" ? "An auction with that name already exists" : error.message, false);
    // Add every Nepali club by default — untick the ones not taking part on the next screen
    const { data: clubs } = await supabase.from("clubs").select("id").eq("team_type", "club").eq("country", "Nepal").eq("gender", "men");
    if (clubs?.length) await supabase.from("auction_clubs").insert(clubs.map((c) => ({ auction_id: data.id, club_id: c.id })));
    router.push(`/admin/auction/${data.id}`);
  }

  const tone = (s: string) => (s === "live" ? "red" : s === "done" ? "grey" : "green") as "red" | "grey" | "green";

  return (
    <>
      <AdminTitle title="Auction" />
      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <Card>
          {rows.length === 0 && <p className="text-ink-soft">No auctions yet. Create one →</p>}
          <div className="divide-y divide-line">
            {rows.map((r) => (
              <Link key={r.id} href={`/admin/auction/${r.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:opacity-80">
                <span className="flex-1">
                  <span className="block font-semibold">{r.name}</span>
                  <span className="text-sm text-ink-soft">{r.starts_at ? new Date(r.starts_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "No date"}{r.purse ? ` · purse ${npr(r.purse)}` : ""}</span>
                </span>
                <Pill text={r.status} tone={tone(r.status)} />
              </Link>
            ))}
          </div>
        </Card>
        <Card title="New auction">
          <form onSubmit={create} className="space-y-4">
            <Label label="Name"><input className="field" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="NFL Player Auction 2027" /></Label>
            <Label label="Starts (Nepal time)"><input className="field" type="datetime-local" value={form.starts} onChange={(e) => setForm({ ...form, starts: e.target.value })} /></Label>
            <div className="grid grid-cols-2 gap-3">
              <Label label="Purse per club (lakh)" hint="Leave empty for no limit"><input className="field" inputMode="decimal" value={form.purse} onChange={(e) => setForm({ ...form, purse: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="e.g. 150" /></Label>
              <Label label="Max players per club" hint="Optional"><input className="field" inputMode="numeric" value={form.squad} onChange={(e) => setForm({ ...form, squad: e.target.value.replace(/\D/g, "") })} placeholder="e.g. 8" /></Label>
            </div>
            <Btn kind="dark" className="w-full">Create auction</Btn>
          </form>
        </Card>
      </div>
      {toast.node}
    </>
  );
}
