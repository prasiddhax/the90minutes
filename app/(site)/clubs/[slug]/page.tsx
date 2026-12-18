import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SITE, jsonLd } from "@/lib/site";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import MatchCard from "@/components/MatchCard";
import StandingsTable from "@/components/StandingsTable";
import { AdSlot, Empty, Section, Skeleton } from "@/components/ui";
import { getClub, getClubMatches, getClubPlayers, getCurrentSeason, getForm, getSeasonTables, type Player, type StandingRow, type TableBlock } from "@/lib/queries";

const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = await getClub(slug);
  if (!c) return { title: "Club not found", robots: { index: false } };
  const description = c.about?.slice(0, 160) ?? `${c.name}${c.city ? ` (${c.city})` : ""} — squad, fixtures, results, form and news.`;
  return {
    title: `${c.name} — squad, fixtures & news`,
    description,
    alternates: { canonical: `/clubs/${c.slug}` },
    openGraph: { title: c.name, description, url: `/clubs/${c.slug}`, ...(c.crest_url ? { images: [{ url: c.crest_url, alt: `${c.name} crest` }] } : {}) },
  };
}

export default function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main>
      <Suspense fallback={<div className="h-[300px] animate-pulse bg-ink" />}>
        <ClubView params={params} />
      </Suspense>
    </main>
  );
}

async function ClubView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const club = await getClub(slug);
  if (!club) notFound();

  const season = await getCurrentSeason();
  const [players, matches, blocks, form] = await Promise.all([
    getClubPlayers(club.id),
    getClubMatches(club.id),
    season ? getSeasonTables(season.id).then((t) => t.blocks) : Promise.resolve([] as TableBlock[]),
    season ? getForm(season.id) : Promise.resolve(new Map<number, string[]>()),
  ]);

  // The table this club appears in (league phase, or its group)
  const block = blocks.find((b) => b.rows.some((r) => r.club_id === club.id));
  const standings: StandingRow[] = block?.rows ?? [];
  const pos = standings.findIndex((r) => r.club_id === club.id);
  const row = standings[pos];
  const next = matches.find((m) => m.status === "scheduled" || m.status === "live" || m.status === "halftime");
  const recent = matches.filter((m) => m.status === "finished").slice(-3).reverse();
  const results = form.get(club.id) ?? [];
  const facts = [club.founded && `Founded ${club.founded}`, club.ground, club.city].filter(Boolean).join(" · ");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "SportsTeam", sport: "Soccer", name: club.name,
        url: `${SITE.url}/clubs/${club.slug}`, logo: club.crest_url ?? undefined, foundingDate: club.founded ? String(club.founded) : undefined,
        location: club.city ? { "@type": "Place", name: club.city } : undefined,
        coach: club.coach ? { "@type": "Person", name: club.coach } : undefined,
      })} />
      <section className="bg-ink px-4 py-10 text-center text-white">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-3">
          <Crest url={club.crest_url} name={club.name} size={96} />
          <h1 className="font-display text-[40px] font-bold uppercase leading-none md:text-[56px]">{club.name}</h1>
          {facts && <p className="text-sm opacity-70">{facts}</p>}
          {club.coach && <p className="text-sm opacity-70">Head coach: {club.coach}</p>}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {[["Position", row && row.played ? ordinal(pos + 1) : "–"], ["Points", row?.points ?? 0], ["Goals", row?.goals_for ?? 0]].map(([k, v]) => (
            <div key={String(k)} className="min-w-[110px] flex-1 rounded-lg border border-line bg-surface px-4 py-3">
              <p className="font-display text-[40px] font-bold uppercase leading-none">{v}</p>
              <p className="label-caps text-ink-soft">{k}</p>
            </div>
          ))}
          <div className="flex items-center gap-1.5 px-1">
            <span className="mr-1 label-caps text-ink-soft">Form</span>
            {results.length === 0 && <span className="text-sm text-ink-soft">—</span>}
            {results.map((x, i) => (
              <span key={i} className={`grid size-6 place-items-center rounded label-caps text-white ${x === "W" ? "bg-win" : x === "D" ? "bg-draw" : "bg-brand"}`}>{x}</span>
            ))}
          </div>
        </div>

        <div className="md:grid md:grid-cols-[1fr_380px] md:gap-10">
          <div>
            <Section title="Squad">
              {players.length === 0 ? <Empty text="Squad will be added soon." /> : <Squad players={players} />}
            </Section>
            {club.about && (
              <Section title="About the club">
                <p className="whitespace-pre-line leading-7">{club.about}</p>
              </Section>
            )}
          </div>

          <aside>
            <Section title={next?.status === "scheduled" ? "Next match" : next ? "Live now" : "Next match"} link={{ href: "/fixtures", label: "All fixtures" }}>
              {next ? <MatchCard match={next} /> : <Empty text="No upcoming fixtures." />}
            </Section>
            {recent.length > 0 && (
              <Section title="Recent results">
                <div className="space-y-3">{recent.map((m) => <MatchCard key={m.id} match={m} />)}</div>
              </Section>
            )}
            {standings.length > 0 && (
              <Section title="Table" link={{ href: "/table", label: "Full table" }}>
                <Suspense fallback={<Skeleton height={300} />}>
                  <StandingsTable rows={standings} mode="compact" highlightClubId={club.id} qualify={block?.stage.qualify_count || 1} relegate={block?.stage.relegate_count ?? 0} />
                </Suspense>
              </Section>
            )}
            <div className="pt-6"><AdSlot /></div>
          </aside>
        </div>
      </div>
    </>
  );
}

function Squad({ players }: { players: Player[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      {[...POSITIONS, null].map((position) => {
        const list = players.filter((p) => (position ? p.position === position : !POSITIONS.includes(p.position ?? "")));
        if (list.length === 0) return null;
        return (
          <div key={position ?? "other"}>
            <p className="bg-page px-4 py-2 label-caps text-ink-soft">{position ? `${position}s` : "Squad"}</p>
            {list.map((p) => (
              <Link key={p.id} href={`/players/${p.slug}`} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0 hover:bg-page">
                <span className="w-7 font-display text-xl font-semibold text-brand-dark">{p.number ?? ""}</span>
                <span className="size-8 shrink-0 rounded-full bg-line bg-cover bg-center" style={p.photo_url ? { backgroundImage: `url(${p.photo_url})` } : undefined} />
                <span className="flex-1 font-display text-xl font-semibold">{p.name}</span>
                <span className="text-ink-soft">›</span>
              </Link>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

