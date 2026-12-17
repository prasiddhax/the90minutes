import { supabase } from "@/lib/supabase";

export type MatchRow = {
  id: number;
  round: number | null;
  kickoff_at: string;
  status: "scheduled" | "live" | "halftime" | "finished" | "postponed";
  minute: number | null;
  home_score: number;
  away_score: number;
  home: { name: string; slug: string };
  away: { name: string; slug: string };
  season: { competition: { slug: string } };
};

export type StandingRow = {
  club_id: number;
  name: string;
  slug: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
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
  category: string;
  cover_url: string | null;
  published_at: string | null;
};

const MATCH_FIELDS = `
  id, round, kickoff_at, status, minute, home_score, away_score,
  home:clubs!home_club_id(name, slug),
  away:clubs!away_club_id(name, slug),
  season:seasons(competition:competitions(slug))
`;

export async function getCurrentSeason() {
  const { data } = await supabase
    .from("seasons")
    .select("id, name, starts_at, competition:competitions(name, slug)")
    .eq("is_current", true)
    .single();
  return data as unknown as Season | null;
}

// Matches from the last 24 hours and the next 48 hours
export async function getTodaysMatches() {
  const now = Date.now();
  const from = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  const to = new Date(now + 48 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("matches")
    .select(MATCH_FIELDS)
    .gte("kickoff_at", from)
    .lte("kickoff_at", to)
    .order("kickoff_at");

  if (error) throw error;
  return (data ?? []) as unknown as MatchRow[];
}

export async function getFirstMatch(seasonId: number) {
  const { data } = await supabase
    .from("matches")
    .select(MATCH_FIELDS)
    .eq("season_id", seasonId)
    .order("kickoff_at")
    .limit(1)
    .maybeSingle();
  return data as unknown as MatchRow | null;
}

export async function getStandings(seasonId: number) {
  const [standings, clubs] = await Promise.all([
    supabase
      .from("standings")
      .select("club_id, name, slug, played, won, drawn, lost, goal_diff, points")
      .eq("season_id", seasonId)
      .order("points", { ascending: false })
      .order("goal_diff", { ascending: false })
      .order("goals_for", { ascending: false }),
    supabase.from("clubs").select("id, name, slug").order("name"),
  ]);

  if (standings.error) throw standings.error;

  const rows = (standings.data ?? []) as StandingRow[];
  const listed = new Set(rows.map((r) => r.club_id));

  // Clubs that haven't played yet go at the bottom with zeros
  for (const c of clubs.data ?? []) {
    if (!listed.has(c.id)) {
      rows.push({ club_id: c.id, name: c.name, slug: c.slug, played: 0, won: 0, drawn: 0, lost: 0, goal_diff: 0, points: 0 });
    }
  }
  return rows;
}


export async function getLatestArticles(limit = 4) {
  const { data, error } = await supabase
    .from("articles")
    .select("id, title, slug, category, cover_url, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as ArticleRow[];
}
export async function getSeasonMatches(seasonId: number) {
  const { data, error } = await supabase
    .from("matches")
    .select(MATCH_FIELDS)
    .eq("season_id", seasonId)
    .order("kickoff_at");

  if (error) throw error;
  return (data ?? []) as unknown as MatchRow[];
}