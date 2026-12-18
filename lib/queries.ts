import { supabase } from "@/lib/supabase";

// Turns a database error into a readable message (shown on screen and in the terminal)
function fail(error: { message: string; hint?: string | null; details?: string | null }): never {
  throw new Error(`Database: ${error.message}${error.hint ? ` — ${error.hint}` : ""}${error.details ? ` (${error.details})` : ""}`);
}

// ---------- Types (like C++ structs for each table) ----------

export type ClubRef = { id: number; name: string; slug: string; crest_url: string | null; team_type?: "club" | "national" };

export type Competition = {
  id: number; name: string; slug: string; short_name: string | null;
  type: "league" | "cup" | "international"; gender: "men" | "women";
  logo_url: string | null; sort_order: number; is_active: boolean;
  hub_slug?: string | null; featured?: boolean; brand_color?: string | null; cover_url?: string | null; intro?: string | null;
};
// Where a competition lives: its hub (/nfl) or the plain page
export const compHref = (c: { slug: string; hub_slug?: string | null }) => (c.hub_slug ? `/${c.hub_slug}` : `/competitions/${c.slug}`);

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
  stream_url: string | null;
  ticket_url: string | null;
  period: import("@/lib/clock").Period;
  period_started_at: string | null;
  clock_offset: number;
  home_pens: number | null;
  away_pens: number | null;
  stage: string | null;
  slug: string | null;
  round_name: string | null;
  stage_id: number | null;
  group_id: number | null;
  added_1h: number | null;
  added_2h: number | null;
  added_et1: number | null;
  added_et2: number | null;
  phase: { id: number; name: string; type: StageType } | null;
  grp: { id: number; name: string } | null;
  home_club_id: number;
  away_club_id: number;
  home: ClubRef;
  away: ClubRef;
  season: { id: number; name: string; competition: { id: number; name: string; slug: string; short_name: string | null; type: string; gender: string } };
};

export type EventRow = {
  id: number;
  minute: number;
  extra_minute: number | null;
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
  competition: Competition;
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
  team_type: "club" | "national";
  gender: string;
  country: string | null;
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
  bio: string | null;
  gender: string;
  club: ClubRef | null;
};

export type CareerRow = {
  id: number; team_name: string; club_id: number | null; competition: string | null;
  from_year: number | null; to_year: number | null; apps: number; goals: number; assists: number;
};

export type LeaderRow = { player: { id: number; name: string; slug: string; photo_url: string | null; gender?: string }; club: ClubRef | null; value: number };

export type StageType = "league" | "groups" | "knockout" | "friendly";
export type Stage = {
  id: number; name: string; type: StageType; sort_order: number; qualify_count: number; relegate_count: number;
  groups: { id: number; name: string; sort_order: number; teams: { team: ClubRef }[] }[];
};
export type Kick = { id: number; club_id: number; kick_no: number; scored: boolean; player_name: string | null; player: { name: string; slug: string } | null };
export type CountdownRow = { id: number; title: string; subtitle: string | null; starts_at: string; link_url: string | null; link_label: string | null; image_url: string | null; live_hours: number };

// Address of a match page
export const matchHref = (m: { id: number; slug: string | null }) => `/match/${m.slug ?? m.id}`;

// ---------- Shared select strings ----------

const CLUB = "id, name, slug, crest_url, team_type";
const COMP = "id, name, slug, short_name, type, gender, logo_url, sort_order, is_active";
const MATCH_FIELDS = `
  id, round, kickoff_at, venue, status, minute, home_score, away_score, highlights_url, stream_url, ticket_url, home_club_id, away_club_id,
  period, period_started_at, clock_offset, home_pens, away_pens, stage, slug, round_name, stage_id, group_id,
  added_1h, added_2h, added_et1, added_et2,
  phase:stages(id, name, type), grp:groups(id, name),
  home:clubs!home_club_id(${CLUB}),
  away:clubs!away_club_id(${CLUB}),
  season:seasons!inner(id, name, competition:competitions!inner(id, name, slug, short_name, type, gender))
`;
const ARTICLE_LIST = "id, title, slug, standfirst, category, cover_url, published_at";

// ---------- Seasons ----------

// Current season of one competition (default: the main league, lowest sort_order among leagues)
export async function getCurrentSeason(competitionSlug?: string) {
  let q = supabase
    .from("seasons")
    .select(`id, name, starts_at, competition:competitions!inner(${COMP})`)
    .eq("is_current", true);
  if (competitionSlug) q = q.eq("competition.slug", competitionSlug);
  else q = q.eq("competition.type", "league").eq("competition.gender", "men");
  const { data } = await q.order("id", { ascending: false });
  const rows = (data ?? []) as unknown as Season[];
  rows.sort((a, b) => a.competition.sort_order - b.competition.sort_order);
  return rows[0] ?? null;
}

export async function getCompetitions(onlyActive = true) {
  let q = supabase.from("competitions").select("*").order("sort_order").order("name");
  if (onlyActive) q = q.eq("is_active", true);
  const { data } = await q;
  return (data ?? []) as Competition[];
}

export async function getCompetition(slug: string) {
  const { data } = await supabase.from("competitions").select("*").eq("slug", slug).maybeSingle();
  return data as Competition | null;
}

// Every live match right now, any competition — Nepal national teams first
export async function getLiveMatches() {
  const { data, error } = await supabase.from("matches").select(MATCH_FIELDS).in("status", ["live", "halftime"]).order("kickoff_at");
  if (error) fail(error);
  const rows = (data ?? []) as unknown as MatchRow[];
  const national = (m: MatchRow) => (m.home.team_type === "national" || m.away.team_type === "national" ? 0 : 1);
  return rows.sort((a, b) => national(a) - national(b));
}

// All matches involving a team (club or national team), optionally only one competition
export async function getTeamMatches(teamId: number) {
  return getClubMatches(teamId);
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
  if (error) fail(error);
  return (data ?? []) as unknown as MatchRow[];
}

export async function getFirstMatch(seasonId: number) {
  const { data } = await supabase.from("matches").select(MATCH_FIELDS).eq("season_id", seasonId).order("kickoff_at").limit(1).maybeSingle();
  return data as unknown as MatchRow | null;
}

export async function getSeasonMatches(seasonId: number) {
  const { data, error } = await supabase.from("matches").select(MATCH_FIELDS).eq("season_id", seasonId).order("kickoff_at");
  if (error) fail(error);
  return (data ?? []) as unknown as MatchRow[];
}

export async function getMatch(id: number) {
  const { data } = await supabase.from("matches").select(MATCH_FIELDS).eq("id", id).maybeSingle();
  return data as unknown as MatchRow | null;
}

export async function getMatchEvents(matchId: number) {
  const { data, error } = await supabase
    .from("match_events")
    .select(`id, minute, extra_minute, type, club_id, description,
      player:players!player_id(id, name, slug, number),
      assist:players!assist_player_id(id, name, slug, number)`)
    .eq("match_id", matchId)
    .order("minute", { ascending: false })
    .order("id", { ascending: false });
  if (error) fail(error);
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
  const [standings, seasonMatches] = await Promise.all([
    supabase.from("standings").select("*").eq("season_id", seasonId),
    supabase.from("matches").select(`home:clubs!home_club_id(${CLUB}), away:clubs!away_club_id(${CLUB})`).eq("season_id", seasonId),
  ]);
  // Teams in this competition = every team with a fixture in this season
  const teamMap = new Map<number, ClubRef>();
  for (const m of (seasonMatches.data ?? []) as unknown as { home: ClubRef; away: ClubRef }[]) {
    teamMap.set(m.home.id, m.home);
    teamMap.set(m.away.id, m.away);
  }
  const clubs = { data: [...teamMap.values()] };
  if (standings.error) fail(standings.error);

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

export type LeaderKind = "goals" | "assists" | "yellow" | "red" | "clean_sheets";

// Leaderboards. competitionId empty = all competitions. seasonId empty = all seasons (all-time).
// All-time across all competitions also adds the past numbers from players' career history.
export type LeaderFilter = { national?: boolean; gender?: string };
export async function getLeaders(kind: LeaderKind, limit = 20, competitionId?: number, seasonId?: number, f: LeaderFilter = {}) {
  const byGender = (r: LeaderRow[]) => (f.gender ? r.filter((x) => (x.player.gender ?? "men") === f.gender) : r);
  if (kind === "clean_sheets") return byGender(await getCleanSheets(1000, competitionId, seasonId, f.national)).slice(0, limit);
  const rows = byGender(await eventLeaders(kind, 1000, competitionId, seasonId, f.national));
  if (!competitionId && !seasonId && !f.national && (kind === "goals" || kind === "assists")) {
    let cq = supabase.from("player_career").select(`player_id, ${kind}, player:players!inner(id, name, slug, photo_url, gender, club:clubs!players_club_id_fkey(${CLUB}))`).gt(kind, 0);
    if (f.gender) cq = cq.eq("player.gender", f.gender);
    const { data } = await cq;
    const map = new Map(rows.map((r) => [r.player.id, r]));
    for (const c of (data ?? []) as unknown as ({ player_id: number; player: LeaderRow["player"] & { club: ClubRef | null } } & Record<string, number>)[]) {
      const cur = map.get(c.player_id);
      if (cur) cur.value += c[kind];
      else map.set(c.player_id, { player: c.player, club: c.player.club, value: c[kind] });
    }
    return [...map.values()].sort((a, b) => b.value - a.value || a.player.name.localeCompare(b.player.name)).slice(0, limit);
  }
  return rows.slice(0, limit);
}

// Clean sheets: the goalkeeper picked for a finished match whose team conceded nothing
async function getCleanSheets(limit: number, competitionId?: number, seasonId?: number, national?: boolean) {
  let q = supabase.from("matches")
    .select(`home_score, away_score, home_keeper_id, away_keeper_id, season_id, season:seasons!inner(competition_id, competition:competitions!inner(type)),
      hk:players!home_keeper_id(id, name, slug, photo_url, gender, club:clubs!players_club_id_fkey(${CLUB})),
      ak:players!away_keeper_id(id, name, slug, photo_url, gender, club:clubs!players_club_id_fkey(${CLUB}))`)
    .eq("status", "finished");
  if (competitionId) q = q.eq("season.competition_id", competitionId);
  if (seasonId) q = q.eq("season_id", seasonId);
  if (national) q = q.eq("season.competition.type", "international");
  const { data, error } = await q;
  if (error) fail(error);
  type K = LeaderRow["player"] & { club: ClubRef | null };
  const map = new Map<number, LeaderRow>();
  const credit = (k: K | null) => {
    if (!k) return;
    const cur = map.get(k.id);
    if (cur) cur.value++;
    else map.set(k.id, { player: k, club: k.club, value: 1 });
  };
  for (const m of (data ?? []) as unknown as { home_score: number; away_score: number; hk: K | null; ak: K | null }[]) {
    if (m.away_score === 0) credit(m.hk);
    if (m.home_score === 0) credit(m.ak);
  }
  return [...map.values()].sort((a, b) => b.value - a.value || a.player.name.localeCompare(b.player.name)).slice(0, limit);
}

async function eventLeaders(kind: "goals" | "assists" | "yellow" | "red", limit = 20, competitionId?: number, seasonId?: number, national?: boolean) {
  const types = kind === "goals" ? ["goal", "penalty"] : kind === "assists" ? ["goal", "penalty"] : [kind];
  const column = kind === "assists" ? "assist_player_id" : "player_id";

  let q = supabase
    .from("match_events")
    .select(`${column}, player:players!${column}(id, name, slug, photo_url, gender, club:clubs!players_club_id_fkey(${CLUB})), match:matches!inner(season_id, season:seasons!inner(competition_id, competition:competitions!inner(type)))`)
    .in("type", types)
    .not(column, "is", null);
  if (competitionId) q = q.eq("match.season.competition_id", competitionId);
  if (seasonId) q = q.eq("match.season_id", seasonId);
  if (national) q = q.eq("match.season.competition.type", "international");
  const { data, error } = await q;
  if (error) fail(error);

  const counts = new Map<number, LeaderRow>();
  for (const row of (data ?? []) as unknown as { player: LeaderRow["player"] & { club: ClubRef | null } }[]) {
    if (!row.player) continue;
    const cur = counts.get(row.player.id);
    if (cur) cur.value++;
    else counts.set(row.player.id, { player: row.player, club: row.player.club, value: 1 });
  }
  return [...counts.values()].sort((a, b) => b.value - a.value || a.player.name.localeCompare(b.player.name)).slice(0, limit);
}

export type StatLine = { key: string; label: string; apps: number; goals: number; assists: number; yellow: number; red: number; clean_sheets: number };

// A player's numbers split by competition (from match events on this site)
export async function getPlayerStatsByCompetition(playerId: number) {
  const { data } = await supabase
    .from("match_events")
    .select("type, player_id, assist_player_id, match_id, match:matches!inner(season:seasons!inner(name, competition:competitions!inner(slug, name, short_name, sort_order)))")
    .or(`player_id.eq.${playerId},assist_player_id.eq.${playerId}`);

  type R = { type: string; player_id: number | null; assist_player_id: number | null; match_id: number;
    match: { season: { name: string; competition: { slug: string; name: string; short_name: string | null; sort_order: number } } } };
  const groups = new Map<string, StatLine & { matches: Set<number>; order: number }>();
  for (const r of (data ?? []) as unknown as R[]) {
    const c = r.match.season.competition;
    const g = groups.get(c.slug) ?? { key: c.slug, label: c.name, apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, clean_sheets: 0, matches: new Set<number>(), order: c.sort_order };
    g.matches.add(r.match_id);
    if (r.player_id === playerId) {
      if (r.type === "goal" || r.type === "penalty") g.goals++;
      if (r.type === "yellow") g.yellow++;
      if (r.type === "red") g.red++;
    }
    if (r.assist_player_id === playerId) g.assists++;
    groups.set(c.slug, g);
  }

  // Matches in goal: count as appearances, and clean sheets when the team conceded nothing
  const { data: kept } = await supabase.from("matches")
    .select("id, status, home_score, away_score, home_keeper_id, away_keeper_id, season:seasons!inner(competition:competitions!inner(slug, name, sort_order))")
    .or(`home_keeper_id.eq.${playerId},away_keeper_id.eq.${playerId}`);
  type KM = { id: number; status: string; home_score: number; away_score: number; home_keeper_id: number | null; season: { competition: { slug: string; name: string; sort_order: number } } };
  for (const m of (kept ?? []) as unknown as KM[]) {
    const c = m.season.competition;
    const g = groups.get(c.slug) ?? { key: c.slug, label: c.name, apps: 0, goals: 0, assists: 0, yellow: 0, red: 0, clean_sheets: 0, matches: new Set<number>(), order: c.sort_order };
    g.matches.add(m.id);
    const conceded = m.home_keeper_id === playerId ? m.away_score : m.home_score;
    if (m.status === "finished" && conceded === 0) g.clean_sheets++;
    groups.set(c.slug, g);
  }
  return [...groups.values()]
    .sort((a, b) => a.order - b.order)
    .map(({ matches, order: _order, ...line }) => ({ ...line, apps: matches.size }));
}

export async function getPlayerCareer(playerId: number) {
  const { data } = await supabase.from("player_career").select("*").eq("player_id", playerId)
    .order("sort_order").order("from_year", { ascending: false, nullsFirst: true });
  return (data ?? []) as CareerRow[];
}

// National squads a player belongs to
export async function getPlayerTeams(playerId: number) {
  const { data } = await supabase.from("team_players").select(`number, is_active, team:clubs(${CLUB}, gender)`).eq("player_id", playerId).eq("is_active", true);
  return (data ?? []) as unknown as { number: number | null; team: ClubRef & { gender: string } }[];
}

// Squad of a national team
export async function getSquad(teamId: number) {
  const { data } = await supabase.from("team_players")
    .select(`number, player:players(id, name, slug, number, position, photo_url, club:clubs!players_club_id_fkey(${CLUB}))`)
    .eq("team_id", teamId).eq("is_active", true);
  return ((data ?? []) as unknown as { number: number | null; player: Player }[])
    .map((r) => ({ ...r.player, number: r.number ?? r.player.number }))
    .sort((a, b) => (a.number ?? 99) - (b.number ?? 99));
}

export async function getNationalTeam(gender: "men" | "women") {
  const { data } = await supabase.from("clubs").select("*").eq("team_type", "national").eq("gender", gender).eq("country", "Nepal").order("id").limit(1).maybeSingle();
  return data as Club | null;
}

// ---------- News ----------

export async function getLatestArticles(limit = 4, category?: string) {
  let q = supabase.from("articles").select(ARTICLE_LIST).eq("status", "published").order("published_at", { ascending: false }).limit(limit);
  if (category) q = q.eq("category", category);
  const { data, error } = await q;
  if (error) fail(error);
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
  const { data, error } = await supabase.from("clubs").select("*").eq("team_type", "club").eq("country", "Nepal").order("name");
  if (error) fail(error);
  return (data ?? []) as Club[];
}

export async function getClub(slug: string) {
  const { data } = await supabase.from("clubs").select("*").eq("slug", slug).maybeSingle();
  return data as Club | null;
}

export async function getClubPlayers(clubId: number) {
  const { data } = await supabase.from("players").select(`*, club:clubs!players_club_id_fkey(${CLUB})`).eq("club_id", clubId).order("number", { nullsFirst: false });
  return (data ?? []) as unknown as Player[];
}

export async function getPlayer(slug: string) {
  const { data } = await supabase.from("players").select(`*, club:clubs!players_club_id_fkey(${CLUB})`).eq("slug", slug).maybeSingle();
  return data as unknown as Player | null;
}

// ---------- Search ----------

export async function search(term: string) {
  const like = `%${term.replace(/[%_,()]/g, " ").trim()}%`;
  const [clubs, players, articles] = await Promise.all([
    supabase.from("clubs").select(CLUB).ilike("name", like).limit(5),
    supabase.from("players").select(`id, name, slug, position, photo_url, club:clubs!players_club_id_fkey(${CLUB})`).ilike("name", like).limit(8),
    supabase.from("articles").select(ARTICLE_LIST).eq("status", "published").ilike("title", like).order("published_at", { ascending: false }).limit(8),
  ]);
  return {
    clubs: (clubs.data ?? []) as ClubRef[],
    players: (players.data ?? []) as unknown as (Pick<Player, "id" | "name" | "slug" | "position" | "photo_url"> & { club: ClubRef | null })[],
    articles: (articles.data ?? []) as ArticleRow[],
  };
}

// Every match in a date window, all competitions
export async function getMatchesBetween(fromMs: number, toMs: number) {
  const { data, error } = await supabase.from("matches").select(MATCH_FIELDS)
    .gte("kickoff_at", new Date(fromMs).toISOString()).lte("kickoff_at", new Date(toMs).toISOString()).order("kickoff_at");
  if (error) fail(error);
  return (data ?? []) as unknown as MatchRow[];
}


// ---------- Match by address (slug) or old number ----------
export async function getMatchByKey(key: string) {
  const q = supabase.from("matches").select(MATCH_FIELDS);
  const { data } = /^\d+$/.test(key) ? await q.eq("id", Number(key)).maybeSingle() : await q.eq("slug", key).maybeSingle();
  return data as unknown as MatchRow | null;
}

// ---------- Stages, groups, tables ----------
export async function getStages(seasonId: number) {
  const { data } = await supabase
    .from("stages")
    .select(`id, name, type, sort_order, qualify_count, relegate_count, groups(id, name, sort_order, teams:group_teams(team:clubs(${CLUB})))`)
    .eq("season_id", seasonId)
    .order("sort_order");
  const stages = (data ?? []) as unknown as Stage[];
  for (const st of stages) st.groups.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  return stages;
}

// Works out a table from finished matches — the same rules as the database view
export function computeTable(matches: MatchRow[], teams: ClubRef[]): StandingRow[] {
  const rows = new Map<number, StandingRow>();
  const row = (t: ClubRef) => {
    if (!rows.has(t.id)) rows.set(t.id, { club_id: t.id, name: t.name, slug: t.slug, crest_url: t.crest_url, played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, goal_diff: 0, points: 0 });
    return rows.get(t.id)!;
  };
  teams.forEach(row);
  for (const m of matches) {
    const h = row(m.home), a = row(m.away);
    if (m.status !== "finished") continue;
    for (const [me, gf, ga] of [[h, m.home_score, m.away_score], [a, m.away_score, m.home_score]] as const) {
      me.played++; me.goals_for += gf; me.goals_against += ga;
      if (gf > ga) { me.won++; me.points += 3; } else if (gf === ga) { me.drawn++; me.points += 1; } else me.lost++;
      me.goal_diff = me.goals_for - me.goals_against;
    }
  }
  return [...rows.values()].sort((x, y) => y.points - x.points || y.goal_diff - x.goal_diff || y.goals_for - x.goals_for || x.name.localeCompare(y.name));
}

export type TableBlock = { stage: Stage; title: string; rows: StandingRow[] };

// All tables of a season: one for a league stage, one per group for group stages
export async function getSeasonTables(seasonId: number) {
  const [stages, matches] = await Promise.all([getStages(seasonId), getSeasonMatches(seasonId)]);
  const blocks: TableBlock[] = [];
  const firstStageId = stages[0]?.id;
  for (const st of stages) {
    const inStage = matches.filter((m) => m.stage_id === st.id || (!m.stage_id && st.id === firstStageId));
    if (st.type === "league") blocks.push({ stage: st, title: st.name, rows: computeTable(inStage, []) });
    if (st.type === "groups") {
      for (const g of st.groups) {
        blocks.push({ stage: st, title: g.name, rows: computeTable(inStage.filter((m) => m.group_id === g.id), g.teams.map((t) => t.team)) });
      }
    }
  }
  return { stages, matches, blocks };
}

// ---------- Penalty shootout ----------
export async function getShootout(matchId: number) {
  const { data } = await supabase.from("shootout_kicks").select("id, club_id, kick_no, scored, player_name, player:players(name, slug)").eq("match_id", matchId).order("kick_no");
  return (data ?? []) as unknown as Kick[];
}

// ---------- Countdowns ----------
// Upcoming (or happening now) countdowns: the soonest, plus any others in the next 7 days (max 3)
export async function getCountdowns() {
  const { data } = await supabase.from("countdowns").select("*").eq("is_active", true).order("starts_at");
  const now = Date.now();
  const live = ((data ?? []) as CountdownRow[]).filter((c) => new Date(c.starts_at).getTime() + c.live_hours * 3600_000 > now);
  if (live.length === 0) return [];
  const first = new Date(live[0].starts_at).getTime();
  return live.filter((c, i) => i === 0 || new Date(c.starts_at).getTime() - Math.max(now, first) < 7 * 86_400_000).slice(0, 3);
}

// ---------- Players directory ----------
export async function getPlayersDirectory(opts: { teamIds?: number[]; position?: string; q?: string; gender?: string }) {
  let q = supabase.from("players").select(`id, name, slug, number, position, photo_url, gender, club_id, club:clubs!players_club_id_fkey(${CLUB})`).order("name").limit(600);
  if (opts.teamIds) q = q.in("club_id", opts.teamIds.length ? opts.teamIds : [-1]);
  if (opts.position) q = q.eq("position", opts.position);
  if (opts.gender) q = q.eq("gender", opts.gender);
  if (opts.q) q = q.ilike("name", `%${opts.q.replace(/[%_,()]/g, " ").trim()}%`);
  const { data } = await q;
  return (data ?? []) as unknown as (Pick<Player, "id" | "name" | "slug" | "number" | "position" | "photo_url" | "gender"> & { club_id: number | null; club: ClubRef | null })[];
}

// Teams taking part in a competition's current season (from its fixtures and groups)
export async function getCompetitionTeamIds(seasonId: number) {
  const [m, g, ct] = await Promise.all([
    supabase.from("matches").select("home_club_id, away_club_id").eq("season_id", seasonId),
    supabase.from("competition_teams").select("team_id").eq("season_id", seasonId),
    supabase.from("group_teams").select("team_id, group:groups!inner(stage:stages!inner(season_id))").eq("group.stage.season_id", seasonId),
  ]);
  const ids = new Set<number>();
  for (const r of m.data ?? []) { ids.add(r.home_club_id); ids.add(r.away_club_id); }
  for (const r of g.data ?? []) ids.add(r.team_id as number);
  for (const r of ct.data ?? []) ids.add(r.team_id as number);
  return [...ids];
}


// ---------- Homepage settings (chosen in Admin → Homepage) ----------
export type HomepageSettings = {
  table: { competition: string; block: string };
  scorers: { competition: string; scope: "season" | "alltime" };
};
export async function getHomepageSettings(): Promise<HomepageSettings> {
  const { data } = await supabase.from("site_settings").select("value").eq("key", "homepage").maybeSingle();
  const v = (data?.value ?? {}) as Partial<HomepageSettings>;
  return {
    table: { competition: v.table?.competition ?? "", block: v.table?.block ?? "" },
    scorers: { competition: v.scorers?.competition ?? "", scope: v.scorers?.scope ?? "season" },
  };
}

// ---------- Clubs grouped by competition ----------
export async function getClubsByCompetition() {
  const comps = (await getCompetitions()).filter((c) => c.type !== "international");
  const seasons = await Promise.all(comps.map((c) => getCurrentSeason(c.slug)));
  const lists = await Promise.all(seasons.map((s) => (s ? getCompetitionTeamIds(s.id) : Promise.resolve([] as number[]))));
  return comps.map((c, i) => ({ competition: c, teamIds: lists[i] }));
}
