"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Crest from "@/components/Crest";
import { AdminTitle, Btn, Card } from "@/components/admin/ui";

type Row = { id: number; name: string; city: string | null; country: string | null; team_type: string; crest_url: string | null; players: { count: number }[] };

export default function ClubsAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [tab, setTab] = useState<"club" | "national">("club");
  useEffect(() => {
    supabase.from("clubs").select("id, name, city, country, team_type, crest_url, players!players_club_id_fkey(count)").order("name").then(({ data }) => setRows((data ?? []) as Row[]));
  }, []);
  const shown = rows.filter((r) => r.team_type === tab);

  return (
    <>
      <AdminTitle title="Teams & clubs">
        <Link href={`/admin/clubs/new?type=${tab}`}><Btn kind="primary">+ Add {tab === "club" ? "club" : "national team"}</Btn></Link>
      </AdminTitle>
      <div className="mb-3 flex gap-2">
        {(["club", "national"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-3.5 py-1.5 label-caps ${tab === t ? "bg-ink text-white" : "border border-line bg-surface"}`}>
            {t === "club" ? "Clubs" : "National teams"}
          </button>
        ))}
      </div>
      <Card>
        <div className="divide-y divide-line">
          {shown.map((c) => (
            <Link key={c.id} href={`/admin/clubs/${c.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
              <Crest url={c.crest_url} name={c.name} size={32} />
              <span className="flex-1 font-display text-lg font-semibold">{c.name}</span>
              <span className="text-sm text-ink-soft">{c.team_type === "national" ? c.country : c.city}</span>
              <span className="w-24 text-right text-sm text-ink-soft">{c.players?.[0]?.count ?? 0} players</span>
              {!c.crest_url && <span className="label-caps text-brand-dark">No crest</span>}
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
