import Link from "next/link";
import { timeAgo } from "@/lib/format";
import type { ArticleRow } from "@/lib/queries";

function Cover({ url, className }: { url: string | null; className: string }) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-lg bg-line bg-cover bg-center ${className}`}
      style={url ? { backgroundImage: `url(${url})` } : undefined}
      role={url ? "img" : undefined}
    />
  );
}

export function NewsCardLarge({ article, headingSize = "text-[28px] md:text-[40px]" }: { article: ArticleRow; headingSize?: string }) {
  return (
    <Link href={`/news/${article.slug}`} className="group block">
      <Cover url={article.cover_url} className="aspect-video w-full" />
      <p className="mt-3 label-caps text-brand-dark">{article.category}</p>
      <h3 className={`mt-1 font-display font-bold uppercase leading-[1.05] group-hover:underline ${headingSize}`}>{article.title}</h3>
      {article.standfirst && <p className="mt-2 text-ink-soft">{article.standfirst}</p>}
      {article.published_at && <p className="mt-2 text-sm text-ink-soft">{timeAgo(article.published_at)}</p>}
    </Link>
  );
}

export function NewsCardCompact({ article }: { article: ArticleRow }) {
  return (
    <Link href={`/news/${article.slug}`} className="group flex gap-3">
      <Cover url={article.cover_url} className="h-[78px] w-[104px]" />
      <div>
        <p className="label-caps text-brand-dark">{article.category}</p>
        <p className="font-display text-xl font-semibold leading-6 group-hover:underline">{article.title}</p>
        {article.published_at && <p className="mt-1 text-sm text-ink-soft">{timeAgo(article.published_at)}</p>}
      </div>
    </Link>
  );
}
