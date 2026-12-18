import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import Crest from "@/components/Crest";
import CompetitionChips from "@/components/views/CompetitionChips";
import { Chips, Empty, PageTitle, Skeleton } from "@/components/ui";
import { getClubs, getCompetitionTeamIds, getCompetitions, getCurrentSeason, getPlayersDirectory, getSquad, getNationalTeam } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Players",
  description: "Every player in Nepali football — Nepal Football League, A Division, women's league and the Nepal national teams. Profiles, stats and clubs.",
  alternates: { canonical: "/players" },
};

const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];
type Params = Promise<{ c?: string; pos?: string; q?: string; team?: string }>;

export default function PlayersPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto max-w-6xl px-4 md:px-6">
      <PageTitle title="Players" />
      <Suspense fallback={<Skeleton height={500} />}>
        <Directory searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Directory({ searchParams }: { searchParams: Params }) {
  const { c, pos, q, team } = await searchParams;
  const activeTeam = team;
  await connection();
  const comps = await getCompetitions();
  const comp = comps.find((x) => x.slug === c);

  // Which teams' players to show
  let players;
  let clubChoices: { id: number; name: string; crest_url: string | null }[] = [];
  if (comp?.type === "international") {
    const national = await getNationalTeam(comp.gender);
    players = national ? (await getSquad(national.id)).map((p) => ({ ...p, club_id: p.club?.id ?? null, gender: comp.gender })) : [];
    if (pos) players = players.filter((p) => p.position === pos);
    if (q) players = players.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  } else {
    let teamIds: number[] | undefined;
    if (comp) {
      const season = await getCurrentSeason(comp.slug);
      teamIds = season ? await getCompetitionTeamIds(season.id) : [];
    }
    const allClubs = await getClubs();
    clubChoices = teamIds ? allClubs.filter((cl) => teamIds!.includes(cl.id)) : allClubs;
    if (team) teamIds = (teamIds ?? [Number(team)]).filter((id) => id === Number(team));
    players = await getPlayersDirectory({ teamIds, position: pos, q });
  }

  const keep = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ c, pos, q, team: activeTeam, ...extra }).filter(([, v]) => v) as [string, string][]);
    return `/players${p.toString() ? `?${p}` : ""}`;
  };

  return (
    <>
      <CompetitionChips comps={comps} active={c} base="/players" allLabel="All players" extra={pos ? `&pos=${pos}` : ""} />
      {clubChoices.length > 0 && (
        <div className="mt-3 -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <div className="flex gap-2 pb-1">
            <Link href={keep({ team: undefined })} className={`shrink-0 rounded-full border px-3 py-1.5 label-caps transition ${!team ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink-soft"}`}>All clubs</Link>
            {clubChoices.map((cl) => (
              <Link key={cl.id} href={keep({ team: String(cl.id) })} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 label-caps transition ${String(cl.id) === team ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink-soft"}`}>
                <Crest url={cl.crest_url} name={cl.name} size={16} />{cl.name}
              </Link>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Chips items={[{ href: keep({ pos: undefined }), label: "All positions", active: !pos }, ...POSITIONS.map((p) => ({ href: keep({ pos: p }), label: `${p}s`, active: p === pos }))]} />
        <form action="/players" className="ml-auto flex gap-2">
          {c && <input type="hidden" name="c" value={c} />}
          {pos && <input type="hidden" name="pos" value={pos} />}
          {team && <input type="hidden" name="team" value={team} />}
          <input name="q" defaultValue={q} placeholder="Search player…" className="field w-56" />
        </form>
      </div>

      <p className="mt-4 label-caps text-ink-soft">{players.length} player{players.length === 1 ? "" : "s"}{comp ? ` · ${comp.name}` : ""}</p>

      {players.length === 0 ? (
        <div className="mt-3"><Empty text="No players here yet. Add squads in Admin → Players." /></div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {players.map((p) => (
            <Link key={p.id} href={`/players/${p.slug}`} className="group overflow-hidden rounded-lg border border-line bg-surface transition hover:border-ink-soft">
              <div className="relative aspect-[4/5] bg-line bg-cover bg-top" style={p.photo_url ? { backgroundImage: `url(${p.photo_url})` } : undefined}>
                {p.number != null && <span className="absolute left-2 top-1 font-display text-3xl font-bold text-brand drop-shadow">{p.number}</span>}
              </div>
              <div className="p-3">
                <p className="truncate font-display text-lg font-semibold leading-tight group-hover:underline">{p.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-soft">
                  {p.club && <Crest url={p.club.crest_url} name={p.club.name} size={14} />}
                  {[p.club?.name, p.position].filter(Boolean).join(" · ")}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
