import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import { AdSlot, Section } from "@/components/ui";
import { getPlayer, getPlayerSeasonStats } from "@/lib/queries";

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
  const stats = await getPlayerSeasonStats(player.id);

  const age = player.birth_date ? Math.floor((Date.now() - new Date(player.birth_date).getTime()) / (365.25 * 86_400_000)) : null;
  const facts: [string, string][] = [
    ["Age", age ? String(age) : "–"],
    ["Nationality", player.nationality ?? "–"],
    ["Height", player.height_cm ? `${(player.height_cm / 100).toFixed(2)} m` : "–"],
    ["Foot", player.foot ?? "–"],
  ];

  return (
    <>
      <section className="overflow-hidden bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-end gap-4 px-4 pt-8 md:px-6">
          <div className="flex-1 pb-8">
            {player.number && <p className="font-display text-[64px] font-bold leading-none text-brand md:text-[96px]">{player.number}</p>}
            <h1 className="font-display text-[40px] font-bold uppercase leading-none md:text-[64px]">{player.name}</h1>
            <p className="mt-2 flex items-center gap-2 text-sm opacity-80">
              {player.club && (
                <Link href={`/clubs/${player.club.slug}`} className="flex items-center gap-2 hover:underline">
                  <Crest url={player.club.crest_url} name={player.club.name} size={20} /> {player.club.name}
                </Link>
              )}
              {player.position && <span>· {player.position}</span>}
            </p>
          </div>
          <div
            className="h-[190px] w-[150px] shrink-0 rounded-t-lg bg-white/10 bg-cover bg-top md:h-[320px] md:w-[260px]"
            style={player.photo_url ? { backgroundImage: `url(${player.photo_url})` } : undefined}
          />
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
          <Section title="This season">
            <div className="grid grid-cols-4 gap-2">
              {[["Apps", stats.matches], ["Goals", stats.goals], ["Assists", stats.assists], ["Cards", stats.yellow + stats.red]].map(([k, v]) => (
                <div key={String(k)} className="rounded-lg border border-line bg-surface py-3 text-center">
                  <p className="font-display text-[40px] font-bold leading-none">{v}</p>
                  <p className="label-caps text-ink-soft">{k}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-soft">Apps counts matches where the player scored, assisted, was booked or substituted.</p>
          </Section>
          <div className="pt-6"><AdSlot /></div>
        </div>
      </div>
    </>
  );
}
