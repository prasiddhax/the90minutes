import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PageTitle, Skeleton } from "@/components/ui";
import { getCompetitions, type Competition } from "@/lib/queries";

export const metadata: Metadata = { title: "Competitions", description: "All Nepali football competitions — leagues, cups and the Nepal national teams.", alternates: { canonical: "/competitions" } };

export default function CompetitionsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle title="Competitions" />
      <Suspense fallback={<Skeleton height={300} />}>
        <List />
      </Suspense>
    </main>
  );
}

async function List() {
  await connection();
  const comps = await getCompetitions();
  const groups: [string, Competition[]][] = [
    ["Men's leagues", comps.filter((c) => c.type === "league" && c.gender === "men")],
    ["Women's leagues", comps.filter((c) => c.type === "league" && c.gender === "women")],
    ["Cups", comps.filter((c) => c.type === "cup")],
    ["Nepal national teams", comps.filter((c) => c.type === "international")],
  ];
  return (
    <div className="space-y-8">
      {groups.filter(([, l]) => l.length).map(([title, list]) => (
        <section key={title}>
          <h2 className="mb-3 font-display text-[28px] font-semibold uppercase">{title}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => (
              <Link key={c.id} href={c.hub_slug ? `/${c.hub_slug}` : c.type === "international" ? `/nepal/${c.gender}` : `/competitions/${c.slug}`}
                className="flex items-center gap-4 rounded-lg border border-line bg-surface p-4 transition hover:border-ink-soft">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-page bg-contain bg-center bg-no-repeat font-display text-lg font-bold text-brand-dark"
                  style={c.logo_url ? { backgroundImage: `url(${c.logo_url})` } : undefined}>
                  {!c.logo_url && (c.short_name ?? c.name).slice(0, 3)}
                </span>
                <span>
                  <span className="block font-display text-xl font-semibold leading-6">{c.name}</span>
                  <span className="text-sm capitalize text-ink-soft">{c.type} · {c.gender}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
