import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import { AdSlot, Empty, Section } from "@/components/ui";
import { getPlayer, getPlayerCareer, getPlayerStatsByCompetition, getPlayerTeams } from "@/lib/queries";
import type { Metadata } from "next";
import { SITE, jsonLd } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPlayer(slug);
  if (!p) return { title: "Player not found", robots: { index: false } };
  const what = [p.position, p.club?.name].filter(Boolean).join(" · ");
  const description = p.bio?.slice(0, 160) ?? `${p.name}${what ? ` — ${what}` : ""}. Profile, stats, goals, assists and career history.`;
  return {
    title: `${p.name}${p.club ? ` (${p.club.name})` : ""} — profile & stats`,
    description,
    alternates: { canonical: `/players/${p.slug}` },
    openGraph: { type: "profile", title: p.name, description, url: `/players/${p.slug}`, ...(p.photo_url ? { images: [{ url: p.photo_url, alt: p.name }] } : {}) },
  };
}

export default function PlayerPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main>
      <Suspense fallback={<div className="h-[300px] animate-pulse bg-ink" />}>
        <PlayerView params={params} />
      </Suspense>
    </main>
  );
}

async function PlayerView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const player = await getPlayer(slug);
  if (!player) notFound();
  const [byComp, career, teams] = await Promise.all([getPlayerStatsByCompetition(player.id), getPlayerCareer(player.id), getPlayerTeams(player.id)]);

  const age = player.birth_date ? Math.floor((Date.now() - new Date(player.birth_date).getTime()) / (365.25 * 86_400_000)) : null;
  const facts: [string, string][] = [
    ["Age", age ? String(age) : "–"],
    ["Nationality", player.nationality ?? "–"],
    ["Height", player.height_cm ? `${(player.height_cm / 100).toFixed(2)} m` : "–"],
    ["Foot", player.foot ?? "–"],
  ];

  // All-time = everything recorded on this site + past numbers entered in the career history
  const isKeeper = player.position === "Goalkeeper" || byComp.some((l) => l.clean_sheets > 0);
  const site = byComp.reduce((t, l) => ({ apps: t.apps + l.apps, goals: t.goals + l.goals, assists: t.assists + l.assists, cs: t.cs + l.clean_sheets }), { apps: 0, goals: 0, assists: 0, cs: 0 });
  const past = career.reduce((t, c) => ({ apps: t.apps + c.apps, goals: t.goals + c.goals, assists: t.assists + c.assists }), { apps: 0, goals: 0, assists: 0 });
  const allTime = { apps: site.apps + past.apps, goals: site.goals + past.goals, assists: site.assists + past.assists };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "Person", name: player.name, url: `${SITE.url}/players/${player.slug}`,
        jobTitle: "Footballer", nationality: player.nationality ?? undefined, birthDate: player.birth_date ?? undefined,
        image: player.photo_url ?? undefined, description: player.bio ?? undefined,
        memberOf: player.club ? { "@type": "SportsTeam", name: player.club.name } : undefined,
      })} />
      <section className="overflow-hidden bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-end gap-4 px-4 pt-8 md:px-6">
          <div className="flex-1 pb-8">
            {player.number && <p className="font-display text-[64px] font-bold leading-none text-brand md:text-[96px]">{player.number}</p>}
            <h1 className="font-display text-[40px] font-bold uppercase leading-none md:text-[64px]">{player.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm opacity-85">
              {player.club && (
                <Link href={`/clubs/${player.club.slug}`} className="flex items-center gap-2 hover:underline">
                  <Crest url={player.club.crest_url} name={player.club.name} size={20} /> {player.club.name}
                </Link>
              )}
              {teams.map((t) => (
                <Link key={t.team.id} href={`/nepal/${t.team.gender}`} className="flex items-center gap-2 hover:underline">
                  <Crest url={t.team.crest_url} name={t.team.name} size={20} /> {t.team.name}{t.number ? ` #${t.number}` : ""}
                </Link>
              ))}
              {player.position && <span>· {player.position}</span>}
            </div>
          </div>
          <div className="h-[190px] w-[150px] shrink-0 rounded-t-lg bg-white/10 bg-cover bg-top md:h-[320px] md:w-[260px]"
            style={player.photo_url ? { backgroundImage: `url(${player.photo_url})` } : undefined} />
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="grid grid-cols-2 border-x border-b border-line bg-surface md:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="border-b border-line px-4 py-3 md:border-b-0">
              <p className="label-caps text-ink-soft">{k}</p>
              <p className="font-display text-xl font-semibold">{v}</p>
            </div>
          ))}
        </div>

        <div className="md:grid md:grid-cols-[1fr_380px] md:gap-10">
          <div>
            {player.bio && (
              <Section title="Profile">
                <p className="whitespace-pre-line text-[17px] leading-8">{player.bio}</p>
              </Section>
            )}

            <Section title="All-time">
              <div className={`grid gap-2 ${isKeeper ? "grid-cols-4" : "grid-cols-3"}`}>
                {[["Apps", allTime.apps], ["Goals", allTime.goals], ["Assists", allTime.assists], ...(isKeeper ? [["Clean sheets", site.cs]] : [])].map(([k, v]) => (
                  <div key={String(k)} className="rounded-lg border border-line bg-surface py-3 text-center">
                    <p className="font-display text-[40px] font-bold leading-none">{v}</p>
                    <p className="label-caps text-ink-soft">{k}</p>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="By competition">
              {byComp.length === 0 ? <Empty text="Stats appear once this player features in a match." /> : (
                <StatTable
                  rows={byComp.map((l) => isKeeper ? [l.label, l.apps, l.clean_sheets, l.goals, l.yellow + l.red] : [l.label, l.apps, l.goals, l.assists, l.yellow + l.red])}
                  head={isKeeper ? ["Competition", "Apps", "Clean sheets", "Goals", "Cards"] : ["Competition", "Apps", "Goals", "Ast", "Cards"]}
                />
              )}
              <p className="mt-2 text-xs text-ink-soft">Apps counts matches where the player scored, assisted, was booked or substituted.</p>
            </Section>

            {career.length > 0 && (
              <Section title="Career">
                <StatTable
                  head={["Team", "Years", "Apps", "Goals", "Ast"]}
                  rows={career.map((c) => [
                    c.competition ? `${c.team_name} · ${c.competition}` : c.team_name,
                    c.from_year ? `${c.from_year}–${c.to_year ?? "now"}` : "–",
                    c.apps, c.goals, c.assists,
                  ])}
                />
              </Section>
            )}
          </div>
          <div className="pt-6"><AdSlot /></div>
        </div>
      </div>
    </>
  );
}

function StatTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-line label-caps text-ink-soft">
            {head.map((h, i) => <th key={h} className={`px-4 py-2 font-semibold ${i ? "text-center" : ""}`}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              {r.map((cell, k) => <td key={k} className={`px-4 py-2.5 ${k ? "text-center font-display text-xl font-semibold" : "font-semibold"}`}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
