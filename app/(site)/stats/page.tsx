import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import { AdSlot, Chips, Empty, PageTitle, Skeleton } from "@/components/ui";
import { getLeaders } from "@/lib/queries";

export const metadata: Metadata = { title: "Player stats" };

const TABS = { goals: "Goals", assists: "Assists", yellow: "Yellow cards", red: "Red cards" } as const;
type Kind = keyof typeof TABS;
type Params = Promise<{ type?: string }>;

export default function StatsPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle eyebrow="Nepal Football League" title="Player stats" />
      <Suspense fallback={<Skeleton height={500} />}>
        <Leaders searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Leaders({ searchParams }: { searchParams: Params }) {
  const { type } = await searchParams;
  await connection();
  const kind: Kind = type && type in TABS ? (type as Kind) : "goals";
  const rows = await getLeaders(kind, 20);

  return (
    <>
      <Chips items={(Object.keys(TABS) as Kind[]).map((k) => ({ href: `/stats?type=${k}`, label: TABS[k], active: k === kind }))} />
      <div className="mt-4 md:grid md:grid-cols-[1fr_380px] md:gap-10">
        {rows.length === 0 ? (
          <Empty text="Stats appear once match events are entered." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {rows.map((r, i) => (
              <Link key={r.player.id} href={`/players/${r.player.slug}`} className={`flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 hover:bg-page ${i === 0 ? "bg-brand-subtle" : ""}`}>
                <span className="w-6 font-display text-xl font-semibold text-ink-soft">{i + 1}</span>
                <span className="size-9 shrink-0 rounded-full bg-line bg-cover bg-center" style={r.player.photo_url ? { backgroundImage: `url(${r.player.photo_url})` } : undefined} />
                <span className="flex-1">
                  <span className="block font-display text-xl font-semibold leading-6">{r.player.name}</span>
                  <span className="flex items-center gap-1.5 text-sm text-ink-soft"><Crest url={r.club?.crest_url} name={r.club?.name ?? ""} size={14} />{r.club?.name}</span>
                </span>
                <span className={`font-display font-bold ${i === 0 ? "text-[40px]" : "text-[28px]"}`}>{r.value}</span>
              </Link>
            ))}
          </div>
        )}
        <aside className="mt-6 md:mt-0"><AdSlot height={600} /></aside>
      </div>
    </>
  );
}
