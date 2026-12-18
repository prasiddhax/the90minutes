import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import ArticleBody from "@/components/ArticleBody";
import YouTube from "@/components/YouTube";
import ShareButtons from "@/components/ShareButtons";
import { NewsCardCompact } from "@/components/NewsCard";
import { AdSlot, Section, Skeleton } from "@/components/ui";
import { getArticle, getLatestArticles } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import type { Metadata } from "next";
import { SITE, jsonLd } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) return { title: "Story not found", robots: { index: false } };
  const description = a.standfirst ?? a.body?.slice(0, 160) ?? SITE.description;
  return {
    title: a.title,
    description,
    alternates: { canonical: `/news/${a.slug}` },
    openGraph: {
      type: "article", title: a.title, description, url: `/news/${a.slug}`,
      publishedTime: a.published_at ?? undefined, section: a.category,
      ...(a.cover_url ? { images: [{ url: a.cover_url, width: 1600, height: 900, alt: a.title }] } : {}),
    },
    twitter: { card: "summary_large_image", title: a.title, description, ...(a.cover_url ? { images: [a.cover_url] } : {}) },
  };
}

export default function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <Suspense fallback={<div className="pt-6"><Skeleton height={600} /></div>}>
        <ArticleView params={params} />
      </Suspense>
    </main>
  );
}

async function ArticleView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const article = await getArticle(slug);
  if (!article) notFound();
  const related = (await getLatestArticles(4)).filter((a) => a.id !== article.id).slice(0, 3);

  return (
    <div className="md:grid md:grid-cols-[1fr_340px] md:gap-12">
      <article className="pt-6">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org", "@type": "NewsArticle",
          headline: article.title, description: article.standfirst ?? undefined,
          image: article.cover_url ? [article.cover_url] : [`${SITE.url}/opengraph-image.png`],
          datePublished: article.published_at, articleSection: article.category,
          author: { "@type": "Organization", name: SITE.name, url: SITE.url },
          publisher: { "@type": "Organization", name: SITE.name, logo: { "@type": "ImageObject", url: `${SITE.url}/icon.png` } },
          mainEntityOfPage: `${SITE.url}/news/${article.slug}`,
        })} />
        <Link href={`/news?category=${encodeURIComponent(article.category)}`} className="label-caps text-brand-dark">{article.category}</Link>
        <h1 className="mt-2 font-display text-[36px] font-bold uppercase leading-[1.05] md:text-[56px]">{article.title}</h1>
        {article.standfirst && <p className="mt-3 text-lg text-ink-soft md:text-xl">{article.standfirst}</p>}
        {article.published_at && <p className="mt-3 text-sm text-ink-soft">{SITE.name} · <time dateTime={article.published_at}>{formatDate(article.published_at)}</time></p>}

        {article.cover_url && (
          <figure className="mt-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={article.cover_url} alt="" className="aspect-video w-full rounded-lg object-cover" />
            {article.cover_credit && <figcaption className="mt-2 text-sm text-ink-soft">{article.cover_credit}</figcaption>}
          </figure>
        )}

        {article.youtube_url && <div className="mt-6"><YouTube url={article.youtube_url} title={article.title} /></div>}

        <div className="mt-6">
          <ArticleBody text={article.body ?? ""} />
        </div>

        <div className="mt-8 border-t border-line pt-4">
          <ShareButtons title={article.title} />
        </div>
      </article>

      <aside>
        {related.length > 0 && (
          <Section title="Read next">
            <div className="space-y-5">{related.map((a) => <NewsCardCompact key={a.id} article={a} />)}</div>
          </Section>
        )}
        <div className="pt-6"><AdSlot height={600} /></div>
      </aside>
    </div>
  );
}
