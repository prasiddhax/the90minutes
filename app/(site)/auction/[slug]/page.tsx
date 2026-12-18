import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import AuctionView from "@/components/auction/AuctionView";
import { Skeleton } from "@/components/ui";
import { getAuction } from "@/lib/auction";

type P = Promise<{ slug: string }>;
type SP = Promise<{ club?: string; view?: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { slug } = await params;
  const a = await getAuction(slug);
  if (!a) return { title: "Auction not found" };
  return { title: `${a.name} — live tracker`, description: `Every sale from the ${a.name}: prices, club purses and new squads.`, alternates: { canonical: `/auction/${slug}` } };
}

export default function Page({ params, searchParams }: { params: P; searchParams: SP }) {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10"><Skeleton height={500} /></div>}>
        <View params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function View({ params, searchParams }: { params: P; searchParams: SP }) {
  const [{ slug }, { club, view }] = await Promise.all([params, searchParams]);
  await connection();
  const auction = await getAuction(slug);
  if (!auction) notFound();
  return <AuctionView auction={auction} base={`/auction/${slug}`} club={club} view={view} />;
}
