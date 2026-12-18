"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card } from "@/components/admin/ui";

type Row = { id: number; name: string; number: number | null; position: string | null; club: { id: number; name: string } | null };

export default function PlayersAdmin() {
  return <Suspense fallback={<p className="text-ink-soft">Loading…</p>}><PlayersList /></Suspense>;
}

function PlayersList() {
  const params = useSearchParams();
  const router = useRouter();
  const club = params.get("club") ?? "";
  const [rows, setRows] = useState<Row[]>([]);
  const [clubs, setClubs] = useState<{ id: number; name: string }[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    supabase.from("clubs").select("id, name").order("name").then(({ data }) => setClubs(data ?? []));
  }, []);

  useEffect(() => {
    let query = supabase.from("players").select("id, name, number, position, club:clubs!players_club_id_fkey(id, name)").order("name");
    if (club) query = query.eq("club_id", Number(club));
    query.then(({ data }) => setRows((data ?? []) as unknown as Row[]));
  }, [club]);

  const shown = rows.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <AdminTitle title="Players">
        <Link href={`/admin/players/new${club ? `?club=${club}` : ""}`}><Btn kind="primary">+ Add player</Btn></Link>
      </AdminTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        <select className="field max-w-xs" value={club} onChange={(e) => router.replace(`/admin/players${e.target.value ? `?club=${e.target.value}` : ""}`)}>
          <option value="">All clubs</option>
          {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input className="field max-w-xs" placeholder="Search player…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card>
        {shown.length === 0 && <p className="text-ink-soft">No players yet. Use “+ Add player”.</p>}
        <div className="divide-y divide-line">
          {shown.map((p) => (
            <Link key={p.id} href={`/admin/players/${p.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:opacity-80">
              <span className="w-10 font-display text-lg font-semibold text-brand-dark">{p.number ? `#${p.number}` : ""}</span>
              <span className="min-w-[160px] flex-1 font-semibold">{p.name}</span>
              <span className="w-56 text-sm text-ink-soft">{p.club?.name}</span>
              <span className="w-28 text-sm text-ink-soft">{p.position}</span>
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
