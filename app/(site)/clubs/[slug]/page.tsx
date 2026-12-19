import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { SITE, jsonLd } from "@/lib/site";
import ClubPoll from "@/components/ClubPoll";
import Crest from "@/components/Crest";
import KickoffCountdown from "@/components/KickoffCountdown";
import MatchCard from "@/components/MatchCard";
import { NewsCardCompact } from "@/components/NewsCard";
import StandingsTable from "@/components/StandingsTable";
import { AdSlot, Empty, Section, Skeleton } from "@/components/ui";
import { getArrivals, getClubExtras, getPollVotes, getTopScorer, headToHeadAll, seasonNumbers, type ClubFull } from "@/lib/club";
import { npr } from "@/lib/auction";
import { matchHref } from "@/lib/queries";
import { getClub, getClubMatches, getClubPlayers, getForm, getSeasonTables, type Player, type StandingRow } from "@/lib/queries";

const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getClub(slug)) as ClubFull | null;
  if (!c) return { title: "Club not found", robots: { index: false } };
  const description = c.about?.slice(0, 160) ?? `${c.name}${c.nickname ? ` (${c.nickname})` : ""}${c.city ? `, ${c.city}` : ""} — squad, fixtures, results, honours, stadium and news.`;
  const image = c.cover_url ?? c.crest_url;
  return {
    title: `${c.name} — squad, fixtures, honours & news`,
    description,
    alternates: { canonical: `/clubs/${c.slug}` },
    openGraph: { title: c.name, description, url: `/clubs/${c.slug}`, ...(image ? { images: [{ url: image, alt: c.name }] } : {}) },
    twitter: { card: c.cover_url ? "summary_large_image" : "summary", title: c.name, description },
  };
}

export default function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main>
      <Suspense fallback={<div className="h-[360px] animate-pulse bg-ink" />}>
        <ClubView params={params} />
      </Suspense>
    </main>
  );
}

async function ClubView({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const club = (await getClub(slug)) as ClubFull | null;
  if (!club) notFound();

  const [players, matches, extras, arrivals] = await Promise.all([getClubPlayers(club.id), getClubMatches(club.id), getClubExtras(club), getArrivals(club.id)]);

  // The club's current season = the season of its most recent (or next) league/cup match
  const now = Date.now();
  const anchor = [...matches].filter((m) => m.season.competition.type !== "international")
    .sort((a, b) => Math.abs(new Date(a.kickoff_at).getTime() - now) - Math.abs(new Date(b.kickoff_at).getTime() - now))[0];
  const season = anchor?.season ?? null;
  const seasonMatches = season ? matches.filter((m) => m.season.id === season.id) : [];
  const [tables, form, topScorer, votes] = await Promise.all([
    season ? getSeasonTables(season.id) : Promise.resolve(null),
    season ? getForm(season.id) : Promise.resolve(new Map<number, string[]>()),
    getTopScorer(club.id, season?.competition.id, season?.id),
    getPollVotes(club.id, season?.name ?? "all"),
  ]);

  const block = tables?.blocks.find((b) => b.rows.some((r) => r.club_id === club.id));
  const standings: StandingRow[] = block?.rows ?? [];
  const pos = standings.findIndex((r) => r.club_id === club.id);
  const row = standings[pos];
  const next = matches.find((m) => m.status === "scheduled" || m.status === "live" || m.status === "halftime");
  const recent = matches.filter((m) => m.status === "finished").slice(-3).reverse();
  const results = form.get(club.id) ?? [];
  const nums = seasonNumbers(club.id, seasonMatches);
  const h2h = headToHeadAll(club.id, matches).slice(0, 10);
  const marquee = players.find((p) => p.id === club.marquee_player_id) ?? null;
  const c1 = club.color || "#111111";
  const c2 = club.color2 || null;
  const socials = ([
    ["Facebook", club.facebook], ["Instagram", club.instagram], ["X", club.x_url], ["TikTok", club.tiktok], ["YouTube", club.youtube], ["Website", club.website],
  ] as const).filter(([, u]) => !!u) as [string, string][];
  const facts = [club.founded && `Founded ${club.founded}`, club.city].filter(Boolean).join(" · ");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@context": "https://schema.org", "@type": "SportsTeam", sport: "Soccer", name: club.name,
        alternateName: club.nickname || club.short_name || undefined,
        url: `${SITE.url}/clubs/${club.slug}`, logo: club.crest_url ?? undefined, image: club.cover_url ?? club.crest_url ?? undefined,
        description: club.about ?? undefined, foundingDate: club.founded ? String(club.founded) : undefined,
        location: club.ground ? { "@type": "StadiumOrArena", name: club.ground, maximumAttendeeCapacity: club.stadium_capacity ?? undefined, image: club.stadium_photo ?? undefined, address: club.city ?? undefined } : club.city ? { "@type": "Place", name: club.city } : undefined,
        coach: club.coach ? { "@type": "Person", name: club.coach, image: club.coach_photo ?? undefined, nationality: club.coach_nationality ?? undefined } : undefined,
        sponsor: extras.sponsors.length ? extras.sponsors.map((s) => ({ "@type": "Organization", name: s.name, url: s.url ?? undefined, logo: s.logo_url ?? undefined })) : undefined,
        sameAs: socials.length ? socials.map(([, u]) => u) : undefined,
        athlete: players.slice(0, 40).map((p) => ({ "@type": "Person", name: p.name, url: `${SITE.url}/players/${p.slug}` })),
      })} />

      {/* ---------- Cover ---------- */}
      <section className="relative overflow-hidden text-white" style={{ background: c1 }}>
        {club.cover_url && <div aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${club.cover_url})` }} />}
        <div aria-hidden className="absolute inset-0" style={{ background: club.cover_url ? `linear-gradient(0deg, ${c1} 0%, ${c1}cc 35%, rgba(0,0,0,0.25) 100%)` : undefined }} />
        {c2 && <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: c2 }} />}
        <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 pb-10 pt-16 text-center md:flex-row md:items-end md:gap-6 md:px-6 md:pt-32 md:text-left">
          <span className="rounded-2xl bg-white/95 p-3 shadow-lg"><Crest url={club.crest_url} name={club.name} size={96} /></span>
          <div className="min-w-0 flex-1">
            {club.nickname && <p className="label-caps opacity-80">“{club.nickname}”</p>}
            <h1 className="font-display text-[40px] font-bold uppercase leading-[0.95] md:text-[64px]">{club.name}</h1>
            {facts && <p className="mt-1 text-sm opacity-80">{facts}</p>}
          </div>
          {socials.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {socials.map(([label, url]) => (
                <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/40 bg-black/20 px-3 py-1.5 label-caps backdrop-blur transition hover:bg-white hover:text-ink">{label}</a>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {/* ---------- Quick facts ---------- */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Fact label={season ? `Position · ${season.competition.short_name ?? season.competition.name}` : "Position"} value={row && row.played ? ordinal(pos + 1) : "–"} />
          <Fact label="Points" value={String(row?.points ?? 0)} />
          <div className="rounded-lg border border-line bg-surface px-4 py-3">
            <p className="mb-2 label-caps text-ink-soft">Form</p>
            <div className="flex gap-1.5">
              {results.length === 0 && <span className="text-sm text-ink-soft">—</span>}
              {results.map((x, i) => <span key={i} className={`grid size-7 place-items-center rounded label-caps text-white ${x === "W" ? "bg-win" : x === "D" ? "bg-draw" : "bg-brand"}`}>{x}</span>)}
            </div>
          </div>
          <Link href={next ? matchHref(next) : "/fixtures"} className="rounded-lg border border-line bg-surface px-4 py-3 hover:border-ink-soft">
            <p className="label-caps text-ink-soft">Next match</p>
            {next ? (
              <>
                <p className="truncate font-display text-lg font-semibold">vs {next.home_club_id === club.id ? next.away.name : next.home.name}</p>
                <KickoffCountdown kickoff={next.kickoff_at} />
              </>
            ) : <p className="font-display text-lg text-ink-soft">TBC</p>}
          </Link>
        </div>

        <div className="md:grid md:grid-cols-[1fr_380px] md:gap-10">
          <div>
            {/* ---------- Marquee player ---------- */}
            {marquee && (
              <Section title="Marquee player">
                <Link href={`/players/${marquee.slug}`} className="group grid overflow-hidden rounded-xl text-white sm:grid-cols-[240px_1fr]" style={{ background: c1 }}>
                  <span className="block aspect-[4/5] bg-white/10 bg-cover bg-top sm:aspect-auto sm:min-h-[280px]" style={marquee.photo_url ? { backgroundImage: `url(${marquee.photo_url})` } : undefined} />
                  <span className="flex flex-col justify-end p-6">
                    <span className="font-display text-6xl font-bold leading-none opacity-30">{marquee.number ?? ""}</span>
                    <span className="mt-2 font-display text-4xl font-bold uppercase leading-none group-hover:underline">{marquee.name}</span>
                    <span className="mt-2 opacity-80">{[marquee.position, marquee.nationality].filter(Boolean).join(" · ")}</span>
                    {topScorer?.player.id === marquee.id && <span className="mt-3 label-caps">Top scorer · {topScorer.value} goals</span>}
                    <span className="mt-4 label-caps opacity-80">View profile →</span>
                  </span>
                </Link>
              </Section>
            )}

            {/* ---------- People ---------- */}
            {(club.coach || club.owner_name || extras.sponsors.length > 0) && (
              <Section title="The club">
                <div className="grid gap-3 sm:grid-cols-2">
                  {club.coach && <Person role="Head coach" name={club.coach} photo={club.coach_photo} sub={[club.coach_nationality, club.coach_since && `Since ${club.coach_since}`].filter(Boolean).join(" · ")} />}
                  {club.owner_name && <Person role={club.owner_title || "Owner"} name={club.owner_name} photo={club.owner_photo} />}
                </div>
                {extras.sponsors.length > 0 && (
                  <div className="mt-3 rounded-lg border border-line bg-surface p-4">
                    <p className="mb-3 label-caps text-ink-soft">Backed by</p>
                    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                      {extras.sponsors.map((s) => {
                        const inner = (
                          <span className="flex items-center gap-3">
                            {s.logo_url && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={s.logo_url} alt={s.name} className="h-10 w-auto max-w-[140px] object-contain" />
                            )}
                            <span><span className="block font-semibold">{s.name}</span>{s.role && <span className="text-xs text-ink-soft">{s.role}</span>}</span>
                          </span>
                        );
                        return s.url ? <a key={s.id} href={s.url} target="_blank" rel="noopener sponsored" className="hover:opacity-80">{inner}</a> : <span key={s.id}>{inner}</span>;
                      })}
                    </div>
                  </div>
                )}
              </Section>
            )}

            {/* ---------- Honours ---------- */}
            {extras.honours.length > 0 && (
              <Section title="Honours">
                <div className="grid gap-3 sm:grid-cols-2">
                  {extras.honours.map((h) => (
                    <div key={h.title} className="flex gap-3 rounded-lg border border-line bg-surface p-4">
                      <span className="text-3xl">{h.kind === "runner-up" ? "🥈" : h.kind === "cup" ? "🏅" : "🏆"}</span>
                      <div className="min-w-0">
                        <p className="font-display text-lg font-semibold leading-tight">{h.title}</p>
                        {h.years.length > 0 && <p className="text-sm text-ink-soft"><b className="text-ink">×{h.years.length}</b> · {h.years.join(", ")}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {/* ---------- Squad ---------- */}
            <Section title="Squad">
              {players.length === 0 ? <Empty text="Squad will be added soon." /> : <Squad players={players} captainId={club.captain_id ?? null} />}
            </Section>

            {/* ---------- Season in numbers ---------- */}
            {nums.played > 0 && (
              <Section title={`${season?.name ?? "Season"} in numbers`}>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Fact label="Played" value={`${nums.played}`} sub={`${nums.w}W ${nums.d}D ${nums.l}L`} />
                  <Fact label="Goals scored" value={`${nums.gf}`} />
                  <Fact label="Conceded" value={`${nums.ga}`} />
                  <Fact label="Clean sheets" value={`${nums.cs}`} />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {topScorer && (
                    <Link href={`/players/${topScorer.player.slug}`} className="rounded-lg border border-line bg-surface px-4 py-3 hover:border-ink-soft">
                      <p className="label-caps text-ink-soft">Top scorer</p>
                      <p className="font-display text-xl font-semibold">{topScorer.player.name} · {topScorer.value}</p>
                    </Link>
                  )}
                  {nums.biggest && (
                    <Link href={matchHref(nums.biggest)} className="rounded-lg border border-line bg-surface px-4 py-3 hover:border-ink-soft">
                      <p className="label-caps text-ink-soft">Biggest win</p>
                      <p className="font-display text-xl font-semibold">{nums.biggest.home.name} {nums.biggest.home_score}–{nums.biggest.away_score} {nums.biggest.away.name}</p>
                    </Link>
                  )}
                </div>
              </Section>
            )}

            {/* ---------- News ---------- */}
            {extras.articles.length > 0 && (
              <Section title={`${club.short_name ?? club.name} news`}>
                <div className="grid gap-5 sm:grid-cols-2">{extras.articles.map((a) => <NewsCardCompact key={a.id} article={a} />)}</div>
              </Section>
            )}

            {/* ---------- Stadium ---------- */}
            {club.ground && (
              <Section title="Stadium">
                <div className="overflow-hidden rounded-xl border border-line bg-surface">
                  {club.stadium_photo && <div className="aspect-[16/7] bg-line bg-cover bg-center" style={{ backgroundImage: `url(${club.stadium_photo})` }} />}
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
                    <p className="flex-1 font-display text-2xl font-bold uppercase">{club.ground}</p>
                    {club.stadium_capacity ? <p><span className="label-caps text-ink-soft">Capacity</span> <b>{club.stadium_capacity.toLocaleString("en-IN")}</b></p> : null}
                    {club.city && <p><span className="label-caps text-ink-soft">City</span> <b>{club.city}</b></p>}
                    {club.stadium_map_url && <a href={club.stadium_map_url} target="_blank" rel="noopener noreferrer" className="label-caps text-brand-dark hover:underline">Directions ↗</a>}
                  </div>
                </div>
              </Section>
            )}

            {/* ---------- History ---------- */}
            {(club.history || club.about) && (
              <Section title="The story of the club">
                {club.about && <p className="text-lg leading-8">{club.about}</p>}
                {club.history && <p className="mt-3 whitespace-pre-line leading-7 text-ink-soft">{club.history}</p>}
              </Section>
            )}
          </div>

          {/* ---------- Sidebar ---------- */}
          <aside>
            <Section title={next && next.status !== "scheduled" ? "Live now" : "Next match"} link={{ href: "/fixtures", label: "All fixtures" }}>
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

            {players.length > 1 && (
              <Section title="Fan vote">
                <ClubPoll clubId={club.id} season={season?.name ?? "all"} initial={votes}
                  players={players.map((p) => ({ id: p.id, name: p.name, number: p.number, photo_url: p.photo_url }))} />
              </Section>
            )}

            {/* Colours & kits */}
            {(club.color || club.home_kit || club.away_kit) && (
              <Section title="Colours & kits">
                <div className="rounded-lg border border-line bg-surface p-4">
                  <div className="flex gap-2">
                    {[club.color, club.color2].filter(Boolean).map((c) => (
                      <span key={c} className="flex items-center gap-2 text-sm"><span className="size-8 rounded-full border border-line" style={{ background: c! }} />{c}</span>
                    ))}
                  </div>
                  {club.home_kit && <p className="mt-3 text-sm"><span className="label-caps text-ink-soft">Home</span> · {club.home_kit}</p>}
                  {club.away_kit && <p className="mt-1 text-sm"><span className="label-caps text-ink-soft">Away</span> · {club.away_kit}</p>}
                </div>
              </Section>
            )}

            {/* Head-to-head */}
            {h2h.length > 0 && (
              <Section title="Head-to-head">
                <div className="divide-y divide-line rounded-lg border border-line bg-surface">
                  {h2h.map((r) => (
                    <Link key={r.opp.id} href={`/clubs/${r.opp.slug}`} className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-page">
                      <Crest url={r.opp.crest_url} name={r.opp.name} size={20} />
                      <span className="flex-1 truncate font-medium">{r.opp.name}</span>
                      <span className="w-6 text-center text-win font-semibold">{r.w}</span>
                      <span className="w-6 text-center text-ink-soft">{r.d}</span>
                      <span className="w-6 text-center text-brand-dark font-semibold">{r.l}</span>
                    </Link>
                  ))}
                  <p className="flex justify-end gap-0 px-3 py-1.5 text-[10px] uppercase tracking-wider text-ink-soft"><span className="w-6 text-center">W</span><span className="w-6 text-center">D</span><span className="w-6 text-center">L</span></p>
                </div>
              </Section>
            )}

            {/* Arrivals */}
            {arrivals.length > 0 && (
              <Section title="Signings">
                <ul className="space-y-2">
                  {arrivals.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 text-sm">
                      <span className="size-9 shrink-0 rounded-full bg-line bg-cover bg-top" style={a.player?.photo_url ? { backgroundImage: `url(${a.player.photo_url})` } : undefined} />
                      <span className="min-w-0 flex-1">
                        {a.player ? <Link href={`/players/${a.player.slug}`} className="font-semibold hover:underline">{a.name}</Link> : <b>{a.name}</b>}
                        <span className="block truncate text-xs text-ink-soft">{a.from_club ? `from ${a.from_club} · ` : ""}{a.auction?.name}</span>
                      </span>
                      <span className="font-display font-semibold">{npr(a.price)}</span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            <div className="pt-6"><AdSlot /></div>
          </aside>
        </div>
      </div>
    </>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-3">
      <p className="font-display text-[36px] font-bold uppercase leading-none">{value}</p>
      <p className="mt-1 label-caps text-ink-soft">{label}{sub ? ` · ${sub}` : ""}</p>
    </div>
  );
}

function Person({ role, name, photo, sub }: { role: string; name: string; photo?: string | null; sub?: string }) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-line bg-surface p-4">
      <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-line bg-cover bg-top font-display text-2xl font-bold text-ink-soft" style={photo ? { backgroundImage: `url(${photo})` } : undefined}>
        {!photo && name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
      </span>
      <div className="min-w-0">
        <p className="label-caps text-ink-soft">{role}</p>
        <p className="font-display text-2xl font-semibold leading-tight">{name}</p>
        {sub && <p className="text-sm text-ink-soft">{sub}</p>}
      </div>
    </div>
  );
}

function Squad({ players, captainId }: { players: Player[]; captainId: number | null }) {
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
                <span className="size-8 shrink-0 rounded-full bg-line bg-cover bg-top" style={p.photo_url ? { backgroundImage: `url(${p.photo_url})` } : undefined} />
                <span className="flex-1 font-display text-xl font-semibold">{p.name}</span>
                {p.id === captainId && <span title="Captain" className="grid size-6 place-items-center rounded bg-ink font-display text-sm font-bold text-white">C</span>}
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
