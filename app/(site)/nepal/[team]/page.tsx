import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import MatchCard from "@/components/MatchCard";
import LiveRefresh from "@/components/LiveRefresh";
import { NewsCardCompact } from "@/components/NewsCard";
import { Chips, Empty, Section, Skeleton } from "@/components/ui";
import { getClubMatches, getLatestArticles, getNationalTeam, getSquad } from "@/lib/queries";

const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];

export async function generateMetadata({ params }: { params: Promise<{ team: string }> }): Promise<Metadata> {
  const { team } = await params;
  const name = team === "women" ? "Nepal women's national football team" : "Nepal national football team";
  return {
    title: `${name} — fixtures, results & squad`,
    description: `${name}: upcoming fixtures, live scores, results, the latest squad and news.`,
    alternates: { canonical: `/nepal/${team}` },
  };
}

// /nepal/men and /nepal/women
export default function NepalPage({ params }: { params: Promise<{ team: string }> }) {
  return (
    <main>
      <Suspense fallback={<div className="h-[260px] animate-pulse bg-ink" />}>
        <View params={params} />
      </Suspense>
    </main>
  );
}

async function View({ params }: { params: Promise<{ team: string }> }) {
  const { team: key } = await params;
  if (key !== "men" && key !== "women") notFound();
  await connection();
  const team = await getNationalTeam(key);
  if (!team) notFound();

  const [matches, squad, news] = await Promise.all([
    getClubMatches(team.id),
    getSquad(team.id),
    getLatestArticles(4, key === "women" ? "Nepal women" : "Nepal national team"),
  ]);
  const live = matches.filter((m) => m.status === "live" || m.status === "halftime");
  const upcoming = matches.filter((m) => m.status === "scheduled" || m.status === "postponed");
  const results = matches.filter((m) => m.status === "finished").reverse();
  const title = key === "women" ? "Nepal women" : "Nepal men";

  return (
    <>
      <LiveRefresh />
      <section className="bg-ink px-4 py-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 text-center md:px-6">
          <Crest url={team.crest_url} name={team.name} size={88} />
          <p className="label-caps text-brand">National team</p>
          <h1 className="font-display text-[44px] font-bold uppercase leading-none md:text-[64px]">{title}</h1>
          {team.coach && <p className="text-sm opacity-70">Head coach: {team.coach}</p>}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="pt-4">
          <Chips items={[
            { href: "/nepal/men", label: "Men", active: key === "men" },
            { href: "/nepal/women", label: "Women", active: key === "women" },
          ]} />
        </div>

        <div className="md:grid md:grid-cols-[1fr_380px] md:gap-10">
          <div>
            {live.length > 0 && (
              <Section title="Live now">
                <div className="grid gap-3 md:grid-cols-2">{live.map((m) => <MatchCard key={m.id} match={m} />)}</div>
              </Section>
            )}
            <Section title="Fixtures">
              {upcoming.length ? <div className="grid gap-3 md:grid-cols-2">{upcoming.slice(0, 6).map((m) => <MatchCard key={m.id} match={m} />)}</div>
                : <Empty text="No upcoming fixtures announced." />}
            </Section>
            <Section title="Results">
              {results.length ? <div className="grid gap-3 md:grid-cols-2">{results.slice(0, 8).map((m) => <MatchCard key={m.id} match={m} />)}</div>
                : <Empty text="No results yet." />}
            </Section>
          </div>

          <aside>
            <Section title="Squad">
              {squad.length === 0 ? <Empty text="Squad will be announced soon." /> : (
                <div className="overflow-hidden rounded-lg border border-line bg-surface">
                  {[...POSITIONS, null].map((pos) => {
                    const list = squad.filter((p) => (pos ? p.position === pos : !POSITIONS.includes(p.position ?? "")));
                    if (!list.length) return null;
                    return (
                      <div key={pos ?? "other"}>
                        <p className="bg-page px-4 py-2 label-caps text-ink-soft">{pos ? `${pos}s` : "Squad"}</p>
                        {list.map((p) => (
                          <Link key={p.id} href={`/players/${p.slug}`} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0 hover:bg-page">
                            <span className="w-7 font-display text-xl font-semibold text-brand-dark">{p.number ?? ""}</span>
                            <span className="flex-1">
                              <span className="block font-semibold leading-5">{p.name}</span>
                              <span className="text-xs text-ink-soft">{p.club?.name}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </Section>
            {news.length > 0 && (
              <Section title="News">
                <div className="space-y-5">{news.map((a) => <NewsCardCompact key={a.id} article={a} />)}</div>
              </Section>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
