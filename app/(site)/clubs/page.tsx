import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import { PageTitle, Skeleton } from "@/components/ui";
import { getClubs } from "@/lib/queries";

export const metadata: Metadata = { title: "Clubs", description: "Every Nepali football club: squads, fixtures, results and news.", alternates: { canonical: "/clubs" } };

export default function ClubsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle eyebrow="Nepal Football League" title="Clubs" />
      <Suspense fallback={<Skeleton height={400} />}>
        <ClubGrid />
      </Suspense>
    </main>
  );
}

async function ClubGrid() {
  await connection();
  const clubs = await getClubs();
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
      {clubs.map((c) => (
        <Link key={c.id} href={`/clubs/${c.slug}`} className="flex flex-col items-center gap-3 rounded-lg border border-line bg-surface px-2 pb-4 pt-6 text-center transition hover:border-ink-soft">
          <Crest url={c.crest_url} name={c.name} size={64} />
          <span>
            <span className="block font-display text-xl font-semibold leading-tight">{c.name}</span>
            {c.city && <span className="text-sm text-ink-soft">{c.city}</span>}
          </span>
        </Link>
      ))}
    </div>
  );
}
