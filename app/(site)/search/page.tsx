import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Crest from "@/components/Crest";
import { NewsCardCompact } from "@/components/NewsCard";
import { Empty, PageTitle, Skeleton } from "@/components/ui";
import { search } from "@/lib/queries";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };
type Params = Promise<{ q?: string }>;

export default function SearchPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-3xl px-4 md:px-6">
      <PageTitle title="Search" />
      <Suspense fallback={<Skeleton height={60} />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Results({ searchParams }: { searchParams: Params }) {
  const q = ((await searchParams).q ?? "").trim();
  const res = q.length >= 2 ? await search(q) : null;
  const nothing = res && !res.clubs.length && !res.players.length && !res.articles.length;

  return (
    <>
      <form action="/search" className="flex gap-2">
        <input name="q" defaultValue={q} autoFocus placeholder="Search clubs, players, news…" className="field text-lg" />
        <button className="rounded-md bg-ink px-5 label-caps text-white">Search</button>
      </form>

      {nothing && <div className="mt-6"><Empty text={`No results for “${q}”.`} /></div>}

      {res && res.clubs.length > 0 && (
        <Group title="Clubs">
          {res.clubs.map((c) => (
            <Link key={c.id} href={`/clubs/${c.slug}`} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 hover:bg-page">
              <Crest url={c.crest_url} name={c.name} size={32} />
              <span className="font-display text-xl font-semibold">{c.name}</span>
            </Link>
          ))}
        </Group>
      )}

      {res && res.players.length > 0 && (
        <Group title="Players">
          {res.players.map((p) => (
            <Link key={p.id} href={`/players/${p.slug}`} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 hover:bg-page">
              <span className="size-8 shrink-0 rounded-full bg-line bg-cover bg-center" style={p.photo_url ? { backgroundImage: `url(${p.photo_url})` } : undefined} />
              <span>
                <span className="block font-display text-xl font-semibold leading-6">{p.name}</span>
                <span className="text-sm text-ink-soft">{[p.club?.name, p.position].filter(Boolean).join(" · ")}</span>
              </span>
            </Link>
          ))}
        </Group>
      )}

      {res && res.articles.length > 0 && (
        <div className="mt-6">
          <p className="mb-3 label-caps text-ink-soft">News</p>
          <div className="space-y-5">{res.articles.map((a) => <NewsCardCompact key={a.id} article={a} />)}</div>
        </div>
      )}
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <p className="mb-2 label-caps text-ink-soft">{title}</p>
      <div className="overflow-hidden rounded-lg border border-line bg-surface">{children}</div>
    </div>
  );
}
