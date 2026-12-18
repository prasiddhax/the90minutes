import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Crest from "@/components/Crest";
import ShareButtons from "@/components/ShareButtons";
import { Skeleton } from "@/components/ui";
import { getLot, npr } from "@/lib/auction";

type P = Promise<{ slug: string; id: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { id } = await params;
  const lot = await getLot(Number(id));
  if (!lot) return { title: "Not found" };
  const title = lot.status === "sold" ? `${lot.name} joins ${lot.club?.name} for ${npr(lot.price)}` : `${lot.name} — ${lot.auction.name}`;
  const image = `/api/auction-card/${lot.id}`;
  return {
    title, description: `${lot.auction.name}: ${title}.`,
    openGraph: { title, images: [{ url: image, width: 1080, height: 1350 }] },
    twitter: { card: "summary_large_image", title, images: [image] },
  };
}

export default function LotPage({ params }: { params: P }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:px-6">
      <Suspense fallback={<Skeleton height={600} />}><Lot params={params} /></Suspense>
    </main>
  );
}

async function Lot({ params }: { params: P }) {
  const { slug, id } = await params;
  const lot = await getLot(Number(id));
  if (!lot || lot.auction.slug !== slug) notFound();
  return (
    <>
      <Link href={`/auction/${slug}`} className="label-caps text-ink-soft hover:text-ink">← {lot.auction.name}</Link>
      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/auction-card/${lot.id}`} alt={`${lot.name} auction card`} width={1080} height={1350} className="h-auto w-full" />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {lot.club && <Link href={`/clubs/${lot.club.slug}`} className="flex items-center gap-2 font-semibold hover:underline"><Crest url={lot.club.crest_url} name={lot.club.name} size={22} /> {lot.club.name}</Link>}
        {lot.player && <Link href={`/players/${lot.player.slug}`} className="font-semibold hover:underline">Player profile →</Link>}
        <a href={`/api/auction-card/${lot.id}?download=1`} className="ml-auto rounded-md border border-line px-3 py-2 label-caps hover:border-ink">Download image</a>
      </div>
      <div className="mt-4"><ShareButtons title={lot.status === "sold" ? `${lot.name} joins ${lot.club?.name} for ${npr(lot.price)}` : lot.name} /></div>
    </>
  );
}
