"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import Crest from "@/components/Crest";
import { AdminTitle, Btn, Card } from "@/components/admin/ui";

type Row = { id: number; name: string; city: string | null; crest_url: string | null; players: { count: number }[] };

export default function ClubsAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    supabase.from("clubs").select("id, name, city, crest_url, players(count)").order("name").then(({ data }) => setRows((data ?? []) as Row[]));
  }, []);

  return (
    <>
      <AdminTitle title="Clubs">
        <Link href="/admin/clubs/new"><Btn kind="primary">+ Add club</Btn></Link>
      </AdminTitle>
      <Card>
        <div className="divide-y divide-line">
          {rows.map((c) => (
            <Link key={c.id} href={`/admin/clubs/${c.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
              <Crest url={c.crest_url} name={c.name} size={32} />
              <span className="flex-1 font-display text-lg font-semibold">{c.name}</span>
              <span className="text-sm text-ink-soft">{c.city}</span>
              <span className="w-24 text-right text-sm text-ink-soft">{c.players?.[0]?.count ?? 0} players</span>
              {!c.crest_url && <span className="label-caps text-brand-dark">No crest</span>}
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
