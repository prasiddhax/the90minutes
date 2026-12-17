"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Pill } from "@/components/admin/ui";
import { STATUS_LABEL, type AMatch } from "@/lib/admin-types";

type Art = { id: number; title: string; status: string; created_at: string };

export default function Dashboard() {
  const [matches, setMatches] = useState<AMatch[]>([]);
  const [articles, setArticles] = useState<Art[]>([]);
  const [counts, setCounts] = useState({ live: 0, played: 0, total: 0, drafts: 0, published: 0 });

  useEffect(() => {
    const now = Date.now();
    (async () => {
      const [m, a, all, arts] = await Promise.all([
        supabase.from("matches").select("*, home:clubs!home_club_id(*), away:clubs!away_club_id(*)")
          .gte("kickoff_at", new Date(now - 2 * 86_400_000).toISOString())
          .lte("kickoff_at", new Date(now + 5 * 86_400_000).toISOString())
          .order("kickoff_at"),
        supabase.from("articles").select("id, title, status, created_at").order("created_at", { ascending: false }).limit(6),
        supabase.from("matches").select("status"),
        supabase.from("articles").select("status"),
      ]);
      setMatches((m.data ?? []) as AMatch[]);
      setArticles((a.data ?? []) as Art[]);
      const s = all.data ?? [];
      const ar = arts.data ?? [];
      setCounts({
        live: s.filter((x) => x.status === "live" || x.status === "halftime").length,
        played: s.filter((x) => x.status === "finished").length,
        total: s.length,
        drafts: ar.filter((x) => x.status === "draft").length,
        published: ar.filter((x) => x.status === "published").length,
      });
    })();
  }, []);

  return (
    <>
      <AdminTitle title="Dashboard">
        <Link href="/admin/news/new"><Btn>+ New article</Btn></Link>
        <Link href="/admin/matches"><Btn kind="primary">Enter scores</Btn></Link>
      </AdminTitle>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Live now", counts.live, counts.live ? "text-brand-dark" : ""],
          ["Matches played", `${counts.played} / ${counts.total}`, ""],
          ["Published articles", counts.published, ""],
          ["Drafts", counts.drafts, ""],
        ].map(([k, v, c]) => (
          <Card key={String(k)}>
            <p className="label-caps text-ink-soft">{k}</p>
            <p className={`font-display text-[40px] font-bold leading-none ${c}`}>{v}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_420px]">
        <Card title="Matches this week">
          {matches.length === 0 && <p className="text-ink-soft">No matches in the next few days.</p>}
          <div className="divide-y divide-line">
            {matches.map((m) => {
              const live = m.status === "live" || m.status === "halftime";
              return (
                <div key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                  <Pill text={live ? `${STATUS_LABEL[m.status]}${m.minute ? ` ${m.minute}'` : ""}` : m.status === "finished" ? "FT" : new Date(m.kickoff_at).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })} tone={live ? "red" : m.status === "finished" ? "dark" : "grey"} />
                  <span className="flex-1 font-display text-lg font-semibold">
                    {m.home?.name} {m.status === "scheduled" ? "vs" : `${m.home_score} – ${m.away_score}`} {m.away?.name}
                  </span>
                  <Link href={`/admin/matches/${m.id}`}><Btn kind={live ? "primary" : "outline"}>{live ? "Update" : m.status === "scheduled" ? "Open" : "Edit"}</Btn></Link>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Recent articles">
          {articles.length === 0 && <p className="text-ink-soft">No articles yet.</p>}
          <div className="divide-y divide-line">
            {articles.map((a) => (
              <Link key={a.id} href={`/admin/news/${a.id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                <span className="flex-1">{a.title}</span>
                <Pill text={a.status === "published" ? "Published" : "Draft"} tone={a.status === "published" ? "green" : "grey"} />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
