import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import AuctionView from "@/components/auction/AuctionView";
import { Empty, PageTitle, Skeleton } from "@/components/ui";
import { getAuction } from "@/lib/auction";

export const metadata: Metadata = {
  title: "Player Auction — live tracker",
  description: "Every sale from the Nepali football player auction, live: prices, club purses, most expensive signings and new squads.",
  alternates: { canonical: "/auction" },
};

type SP = Promise<{ club?: string; view?: string }>;

export default function AuctionPage({ searchParams }: { searchParams: SP }) {
  return (
    <main>
      <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10"><Skeleton height={500} /></div>}>
        <Latest searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Latest({ searchParams }: { searchParams: SP }) {
  const { club, view } = await searchParams;
  await connection();
  const auction = await getAuction();
  if (!auction) return <div className="mx-auto max-w-6xl px-4 md:px-6"><PageTitle title="Player auction" /><Empty text="No auction announced yet." /></div>;
  return <AuctionView auction={auction} base="/auction" club={club} view={view} />;
}
