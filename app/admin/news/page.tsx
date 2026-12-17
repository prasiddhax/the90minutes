"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { AdminTitle, Btn, Card, Pill } from "@/components/admin/ui";

type Row = { id: number; title: string; category: string; status: string; featured: boolean; published_at: string | null; created_at: string };

export default function NewsAdmin() {
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");

  useEffect(() => {
    supabase.from("articles").select("id, title, category, status, featured, published_at, created_at").order("created_at", { ascending: false })
      .then(({ data }) => setRows((data ?? []) as Row[]));
  }, []);

  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  return (
    <>
      <AdminTitle title="News">
        <Link href="/admin/news/new"><Btn kind="primary">+ New article</Btn></Link>
      </AdminTitle>
      <div className="mb-3 flex gap-2">
        {(["all", "published", "draft"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3.5 py-1.5 label-caps ${filter === f ? "bg-ink text-white" : "border border-line bg-surface"}`}>
            {f === "all" ? "All" : f === "published" ? "Published" : "Drafts"}
          </button>
        ))}
      </div>
      <Card>
        {shown.length === 0 && <p className="text-ink-soft">No articles yet.</p>}
        <div className="divide-y divide-line">
          {shown.map((r) => (
            <Link key={r.id} href={`/admin/news/${r.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:opacity-80">
              <span className="min-w-[200px] flex-1 font-semibold">{r.title}</span>
              <span className="text-sm text-ink-soft">{r.category}</span>
              {r.featured && <Pill text="Featured" tone="red" />}
              <Pill text={r.status === "published" ? "Published" : "Draft"} tone={r.status === "published" ? "green" : "grey"} />
              <span className="w-24 text-right text-sm text-ink-soft">{new Date(r.published_at ?? r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
