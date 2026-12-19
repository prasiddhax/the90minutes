import { supabase } from "@/lib/supabase";
import { getLeaders, type ArticleRow, type Club, type ClubRef, type MatchRow, type Player } from "@/lib/queries";

// Extra club fields added by supabase/09_club_pages.sql (all optional so the page works before it runs)
export type ClubFull = Club & {
  cover_url?: string | null; nickname?: string | null; history?: string | null;
  coach_photo?: string | null; coach_nationality?: string | null; coach_since?: number | null;
  owner_name?: string | null; owner_title?: string | null; owner_photo?: string | null;
  marquee_player_id?: number | null; captain_id?: number | null;
  stadium_photo?: string | null; stadium_capacity?: number | null; stadium_map_url?: string | null;
  color2?: string | null; home_kit?: string | null; away_kit?: string | null;
  facebook?: string | null; instagram?: string | null; x_url?: string | null; tiktok?: string | null; youtube?: string | null; website?: string | null;
};
export type Sponsor = { id: number; name: string; role: string | null; logo_url: string | null; url: string | null };
export type Honour = { title: string; years: string[]; kind: string };

export async function getClubExtras(club: ClubFull) {
  const [sponsors, manual, champs, news] = await Promise.all([
    supabase.from("club_sponsors").select("id, name, role, logo_url, url").eq("club_id", club.id).order("sort_order"),
    supabase.from("club_honours").select("title, years, kind").eq("club_id", club.id).order("sort_order"),
    supabase.from("seasons").select("name, competition:competitions(name)").eq("champion_club_id", club.id),
    supabase.from("article_clubs").select("article:articles!inner(id, title, slug, standfirst, category, cover_url, published_at, status)")
      .eq("club_id", club.id).eq("article.status", "published"),
  ]);

  // Merge hand-entered honours with champions set in Admin → Competitions
  const map = new Map<string, Honour>();
  for (const h of (manual.data ?? []) as { title: string; years: string | null; kind: string }[]) {
    map.set(h.title.toLowerCase(), { title: h.title, kind: h.kind, years: (h.years ?? "").split(/[,;]/).map((y) => y.trim()).filter(Boolean) });
  }
  for (const s of (champs.data ?? []) as unknown as { name: string; competition: { name: string } | null }[]) {
    if (!s.competition) continue;
    const key = s.competition.name.toLowerCase();
    const h = map.get(key) ?? { title: s.competition.name, kind: "title", years: [] };
    if (!h.years.includes(s.name)) h.years.push(s.name);
    map.set(key, h);
  }
  const honours = [...map.values()].map((h) => ({ ...h, years: [...h.years].sort() }))
    .sort((a, b) => Number(a.kind === "runner-up") - Number(b.kind === "runner-up") || b.years.length - a.years.length);

  const articles = ((news.data ?? []) as unknown as { article: ArticleRow }[]).map((r) => r.article)
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? "")).slice(0, 6);

  return { sponsors: (sponsors.data ?? []) as Sponsor[], honours, articles };
}

// Numbers for the club's current season, worked out from its matches
export function seasonNumbers(clubId: number, matches: MatchRow[]) {
  const done = matches.filter((m) => m.status === "finished" && m.home_score != null && m.away_score != null);
  let gf = 0, ga = 0, cs = 0, w = 0, d = 0, l = 0;
  let biggest: { m: MatchRow; diff: number } | null = null;
  for (const m of done) {
    const home = m.home_club_id === clubId;
    const f = (home ? m.home_score : m.away_score)!, a = (home ? m.away_score : m.home_score)!;
    gf += f; ga += a; if (a === 0) cs++;
    if (f > a) w++; else if (f === a) d++; else l++;
    if (f - a > 0 && (!biggest || f - a > biggest.diff || (f - a === biggest.diff && f > ((biggest.m.home_club_id === clubId ? biggest.m.home_score : biggest.m.away_score) ?? 0)))) biggest = { m, diff: f - a };
  }
  return { played: done.length, gf, ga, cs, w, d, l, biggest: biggest?.m ?? null };
}

// Record against every opponent (all matches on the site)
export function headToHeadAll(clubId: number, matches: MatchRow[]) {
  const map = new Map<number, { opp: ClubRef; p: number; w: number; d: number; l: number }>();
  for (const m of matches) {
    if (m.status !== "finished" || m.home_score == null || m.away_score == null) continue;
    const home = m.home_club_id === clubId;
    const opp = home ? m.away : m.home;
    const f = home ? m.home_score : m.away_score, a = home ? m.away_score : m.home_score;
    const r = map.get(opp.id) ?? { opp, p: 0, w: 0, d: 0, l: 0 };
    r.p++; if (f > a) r.w++; else if (f === a) r.d++; else r.l++;
    map.set(opp.id, r);
  }
  return [...map.values()].sort((a, b) => b.p - a.p || a.opp.name.localeCompare(b.opp.name));
}

export async function getTopScorer(clubId: number, competitionId?: number, seasonId?: number) {
  if (!seasonId) return null;
  const rows = await getLeaders("goals", 200, competitionId, seasonId);
  return rows.find((r) => r.club?.id === clubId) ?? null;
}

// Arrivals: players bought at an auction + recent moves recorded in player careers
export async function getArrivals(clubId: number) {
  const { data } = await supabase.from("auction_lots").select("id, name, price, sold_at, from_club, player:players(slug, photo_url), auction:auctions(name, slug)")
    .eq("club_id", clubId).eq("status", "sold").order("sold_at", { ascending: false }).limit(12);
  return (data ?? []) as unknown as { id: number; name: string; price: number | null; sold_at: string | null; from_club: string | null; player: { slug: string; photo_url: string | null } | null; auction: { name: string; slug: string } | null }[];
}

export async function getPollVotes(clubId: number, season: string) {
  const { data } = await supabase.from("club_poll_votes").select("player_id").eq("club_id", clubId).eq("season", season);
  const counts: Record<number, number> = {};
  for (const r of (data ?? []) as { player_id: number }[]) counts[r.player_id] = (counts[r.player_id] ?? 0) + 1;
  return counts;
}

export const firstPhotoPlayer = (players: Player[], id?: number | null) => (id ? players.find((p) => p.id === id) ?? null : null);
