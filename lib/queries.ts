import { supabase } from "@/lib/supabase";

// ---------- Types (like C++ structs for each table) ----------

export type ClubRef = { id: number; name: string; slug: string; crest_url: string | null };

export type MatchRow = {
  id: number;
  round: number | null;
  kickoff_at: string;
  venue: string | null;
  status: "scheduled" | "live" | "halftime" | "finished" | "postponed";
  minute: number | null;
  home_score: number;
  away_score: number;
  highlights_url: string | null;
  home_club_id: number;
  away_club_id: number;
  home: ClubRef;
  away: ClubRef;
  season: { id: number; name: string; competition: { name: string; slug: string } };
};

export type EventRow = {
  id: number;
  minute: number;
  type: "goal" | "own_goal" | "penalty" | "yellow" | "red" | "sub";
  club_id: number | null;
  description: string | null;
  player: { id: number; name: string; slug: string; number: number | null } | null;
  assist: { id: number; name: string; slug: string; number: number | null } | null;
};

export type StandingRow = {
  club_id: number;
  name: string;
  slug: string;
  crest_url: string | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_diff: number;
  points: number;
};

export type Season = {
  id: number;
  name: string;
  starts_at: string | null;
  competition: { name: string; slug: string };
};

export type ArticleRow = {
  id: number;
  title: string;
  slug: string;
  standfirst: string | null;
  category: string;
  cover_url: string | null;
  published_at: string | null;
};

export type Article = ArticleRow & {
  body: string | null;
  cover_credit: string | null;
  youtube_url: string | null;
};

export type Club = ClubRef & {
  short_name: string | null;
  founded: number | null;
  ground: string | null;
  city: string | null;
  coach: string | null;
  about: string | null;
  color: string | null;
};

export type Player = {
  id: number;
  name: string;
  slug: string;
  number: number | null;
  position: string | null;
  photo_url: string | null;
  birth_date: string | null;
  nationality: string | null;
  height_cm: number | null;
  foot: string | null;
  club: ClubRef | null;
};

export type LeaderRow = { player: { id: number; name: string; slug: string; photo_url: string | null }; club: ClubRef | null; value: number };

// ---------- Shared select strings ----------

const CLUB = "id, name, slug, crest_url";
const MATCH_FIELDS = `
  id, round, kickoff_at, venue, status, minute, home_score, away_score, highlights_url, home_club_id, away_club_id,
  home:clubs!home_club_id(${CLUB}),
  away:clubs!away_club_id(${CLUB}),
  season:seasons(id, name, competition:competitions(name, slug))
`;
const ARTICLE_LIST = "id, title, slug, standfirst, category, cover_url, published_at";

// ---------- Seasons ----------

export async function getCurrentSeason() {
  const { data } = await supabase
    .from("seasons")
    .select("id, name, starts_at, competition:competitions(name, slug)")
    .eq("is_current", true)
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data as unknown as Season | null;
}

// ---------- Matches ----------

// Matches from the last 24 hours and the next 48 hours
export async function getTodaysMatches() {
  const now = Date.now();
  const { data, error } = await supabase
    .from("matches")
    .select(MATCH_FIELDS)
    .gte("kickoff_at", new Date(now - 24 * 3600_000).toISOString())
    .lte("kickoff_at", new Date(now + 48 * 3600_000).toISOString())
    .order("kickoff_at");
  if (error) throw error;
  return (data ?? []) as unknown as MatchRow[];
}

export async function getFirstMatch(seasonId: number) {
  const { data } = await supabase.from("matches").select(MATCH_FIELDS).eq("season_id", seasonId).order("kickoff_at").limit(1).maybeSingle();
  return data as unknown as MatchRow | null;
}

export async function getSeasonMatches(seasonId: number) {
  const { data, error } = await supabase.from("matches").select(MATCH_FIELDS).eq("season_id", seasonId).order("kickoff_at");
  if (error) throw error;
  return (data ?? []) as unknown as MatchRow[];
}

export async function getMatch(id: number) {
  const { data } = await supabase.from("matches").select(MATCH_FIELDS).eq("id", id).maybeSingle();
  return data as unknown as MatchRow | null;
}

export async function getMatchEvents(matchId: number) {
  const { data, error } = await supabase
    .from("match_events")
    .select(`id, minute, type, club_id, description,
      player:players!player_id(id, name, slug, number),
      assist:players!assist_player_id(id, name, slug, number)`)
    .eq("match_id", matchId)
    .order("minute", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as EventRow[];
}

// Last 5 finished meetings between two clubs
export async function getHeadToHead(a: number, b: number, excludeId: number) {
  const { data } = await supabase
    .from("matches")
    .select(MATCH_FIELDS)
    .eq("status", "finished")
    .neq("id", excludeId)
    .or(`and(home_club_id.eq.${a},away_club_id.eq.${b}),and(home_club_id.eq.${b},away_club_id.eq.${a})`)
    .order("kickoff_at", { ascending: false })
    .limit(5);
  return (data ?? []) as unknown as MatchRow[];
}

export async function getClubMatches(clubId: number) {
  const { data } = await supabase
    .from("matches")
    .select(MATCH_FIELDS)
    .or(`home_club_id.eq.${clubId},away_club_id.eq.${clubId}`)
    .order("kickoff_at");
  return (data ?? []) as unknown as MatchRow[];
}

// ---------- League table ----------

export async function getStandings(seasonId: number) {
  const [standings, clubs] = await Promise.all([
    supabase.from("standings").select("*").eq("season_id", seasonId),
    supabase.from("clubs").select(CLUB).order("name"),
  ]);
  if (standings.error) throw standings.error;

  const rows = ((standings.data ?? []) as StandingRow[]).map((r) => ({
    ...r,
    played: Number(r.played), won: Number(r.won), drawn: Number(r.drawn), lost: Number(r.lost),
    goals_for: Number(r.goals_for), goals_against: Number(r.goals_against),
    goal_diff: Number(r.goal_diff), points: Number(r.points),
  }));
  const listed = new Set(rows.map((r) => r.club_id));

  // Clubs that haven't played yet still appear, with zeros
  for (const c of (clubs.data ?? []) as ClubRef[]) {
    if (!listed.has(c.id)) {
      rows.push({ club_id: c.id, name: c.name, slug: c.slug, crest_url: c.crest_url, played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, goal_diff: 0, points: 0 });
    }
  }

  // Points, then goal difference, then goals scored, then name
  return rows.sort((x, y) => y.points - x.points || y.goal_diff - x.goal_diff || y.goals_for - x.goals_for || x.name.localeCompare(y.name));
}

// Form: last 5 results per club, newest last ("WWDLW")
export async function getForm(seasonId: number) {
  const matches = (await getSeasonMatches(seasonId)).filter((m) => m.status === "finished");
  const form = new Map<number, string[]>();
  for (const m of matches) {
    const h = m.home_score > m.away_score ? "W" : m.home_score === m.away_score ? "D" : "L";
    const a = h === "W" ? "L" : h === "L" ? "W" : "D";
    form.set(m.home_club_id, [...(form.get(m.home_club_id) ?? []), h]);
    form.set(m.away_club_id, [...(form.get(m.away_club_id) ?? []), a]);
  }
  return new Map([...form].map(([k, v]) => [k, v.slice(-5)]));
}

// ---------- Player stats (calculated from match events) ----------

export async function getLeaders(kind: "goals" | "assists" | "yellow" | "red", limit = 20) {
  const types = kind === "goals" ? ["goal", "penalty"] : kind === "assists" ? ["goal", "penalty"] : [kind];
  const column = kind === "assists" ? "assist_player_id" : "player_id";

  const { data, error } = await supabase
    .from("match_events")
    .select(`${column}, player:players!${column}(id, name, slug, photo_url, club:clubs(${CLUB}))`)
    .in("type", types)
    .not(column, "is", null);
  if (error) throw error;

  const counts = new Map<number, LeaderRow>();
  for (const row of (data ?? []) as unknown as { player: LeaderRow["player"] & { club: ClubRef | null } }[]) {
    if (!row.player) continue;
    const cur = counts.get(row.player.id);
    if (cur) cur.value++;
    else counts.set(row.player.id, { player: row.player, club: row.player.club, value: 1 });
  }
  return [...counts.values()].sort((a, b) => b.value - a.value || a.player.name.localeCompare(b.player.name)).slice(0, limit);
}

export async function getPlayerSeasonStats(playerId: number) {
  const { data } = await supabase
    .from("match_events")
    .select("type, player_id, assist_player_id, match_id")
    .or(`player_id.eq.${playerId},assist_player_id.eq.${playerId}`);
  const rows = data ?? [];
  const mine = rows.filter((r) => r.player_id === playerId);
  return {
    goals: mine.filter((r) => r.type === "goal" || r.type === "penalty").length,
    assists: rows.filter((r) => r.assist_player_id === playerId).length,
    yellow: mine.filter((r) => r.type === "yellow").length,
    red: mine.filter((r) => r.type === "red").length,
    matches: new Set(rows.map((r) => r.match_id)).size,
  };
}

// ---------- News ----------

export async function getLatestArticles(limit = 4, category?: string) {
  let q = supabase.from("articles").select(ARTICLE_LIST).eq("status", "published").order("published_at", { ascending: false }).limit(limit);
  if (category) q = q.eq("category", category);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as ArticleRow[];
}

export async function getFeaturedArticle() {
  const { data } = await supabase.from("articles").select(ARTICLE_LIST).eq("status", "published").eq("featured", true)
    .order("published_at", { ascending: false }).limit(1).maybeSingle();
  return data as ArticleRow | null;
}

export async function getArticle(slug: string) {
  const { data } = await supabase.from("articles").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
  return data as Article | null;
}

export async function getCategories() {
  const { data } = await supabase.from("articles").select("category").eq("status", "published");
  return [...new Set((data ?? []).map((r) => r.category as string))].sort();
}

// ---------- Clubs & players ----------

export async function getClubs() {
  const { data, error } = await supabase.from("clubs").select("*").order("name");
  if (error) throw error;
  return (data ?? []) as Club[];
}

export async function getClub(slug: string) {
  const { data } = await supabase.from("clubs").select("*").eq("slug", slug).maybeSingle();
  return data as Club | null;
}

export async function getClubPlayers(clubId: number) {
  const { data } = await supabase.from("players").select(`*, club:clubs(${CLUB})`).eq("club_id", clubId).order("number", { nullsFirst: false });
  return (data ?? []) as unknown as Player[];
}

export async function getPlayer(slug: string) {
  const { data } = await supabase.from("players").select(`*, club:clubs(${CLUB})`).eq("slug", slug).maybeSingle();
  return data as unknown as Player | null;
}

// ---------- Search ----------

export async function search(term: string) {
  const like = `%${term.replace(/[%_,()]/g, " ").trim()}%`;
  const [clubs, players, articles] = await Promise.all([
    supabase.from("clubs").select(CLUB).ilike("name", like).limit(5),
    supabase.from("players").select(`id, name, slug, position, photo_url, club:clubs(${CLUB})`).ilike("name", like).limit(8),
    supabase.from("articles").select(ARTICLE_LIST).eq("status", "published").ilike("title", like).order("published_at", { ascending: false }).limit(8),
  ]);
  return {
    clubs: (clubs.data ?? []) as ClubRef[],
    players: (players.data ?? []) as unknown as (Pick<Player, "id" | "name" | "slug" | "position" | "photo_url"> & { club: ClubRef | null })[],
    articles: (articles.data ?? []) as ArticleRow[],
  };
}
