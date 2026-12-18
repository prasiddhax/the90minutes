import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { NewsCardCompact, NewsCardLarge } from "@/components/NewsCard";
import { AdSlot, Chips, Empty, PageTitle, Section, Skeleton } from "@/components/ui";
import { getCategories, getLatestArticles } from "@/lib/queries";

export const metadata: Metadata = { title: "Nepali football news", description: "The latest Nepali football news: match reports, transfers, interviews and the Nepal national teams.", alternates: { canonical: "/news" } };

type Params = Promise<{ category?: string; page?: string }>;

export default function NewsPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle title="News" />
      <Suspense fallback={<Skeleton height={500} />}>
        <NewsList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function NewsList({ searchParams }: { searchParams: Params }) {
  const { category, page } = await searchParams;
  await connection();
  const limit = 13 * Math.max(1, Number(page) || 1);
  const [articles, categories, mostRead] = await Promise.all([getLatestArticles(limit + 1, category), getCategories(), getLatestArticles(5)]);
  const hasMore = articles.length > limit;
  const list = articles.slice(0, limit);
  const [top, ...rest] = list;

  return (
    <>
      <Chips items={[
        { href: "/news", label: "All", active: !category },
        ...categories.map((c) => ({ href: `/news?category=${encodeURIComponent(c)}`, label: c, active: c === category })),
      ]} />

      {!top ? (
        <div className="mt-6"><Empty title="No stories yet" text="First stories coming soon." /></div>
      ) : (
        <div className="md:grid md:grid-cols-[1fr_380px] md:gap-10">
          <div>
            <div className="mt-6"><NewsCardLarge article={top} /></div>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {rest.map((a) => <NewsCardCompact key={a.id} article={a} />)}
            </div>
            {hasMore && (
              <a
                href={`/news?${new URLSearchParams({ ...(category ? { category } : {}), page: String((Number(page) || 1) + 1) })}`}
                className="mt-8 block rounded-lg border border-ink py-3 text-center label-caps"
              >
                Load more stories
              </a>
            )}
          </div>
          <aside>
            <Section title="Latest">
              <ol className="overflow-hidden rounded-lg border border-line bg-surface">
                {mostRead.map((a, i) => (
                  <li key={a.id} className="border-b border-line last:border-b-0">
                    <a href={`/news/${a.slug}`} className="flex gap-3 px-4 py-3 hover:bg-page">
                      <span className="font-display text-[28px] font-bold leading-none text-brand">{i + 1}</span>
                      <span className="font-display text-lg font-semibold leading-tight">{a.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </Section>
            <div className="pt-6"><AdSlot height={600} /></div>
          </aside>
        </div>
      )}
    </>
  );
}
