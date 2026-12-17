// Row shapes the admin screens work with
export type AClub = { id: number; name: string; short_name: string | null; slug: string; crest_url: string | null };
export type AMatch = {
  id: number; season_id: number; round: number | null; kickoff_at: string; venue: string | null;
  status: "scheduled" | "live" | "halftime" | "finished" | "postponed"; minute: number | null;
  home_score: number; away_score: number; highlights_url: string | null;
  home_club_id: number; away_club_id: number;
  home?: AClub; away?: AClub;
};
export type APlayer = { id: number; name: string; slug: string; number: number | null; position: string | null; club_id: number | null };
export type AEvent = {
  id: number; match_id: number; minute: number; type: "goal" | "own_goal" | "penalty" | "yellow" | "red" | "sub";
  club_id: number | null; player_id: number | null; assist_player_id: number | null; description: string | null;
};

export const STATUS_LABEL: Record<AMatch["status"], string> = {
  scheduled: "Not started", live: "Live", halftime: "Half time", finished: "Full time", postponed: "Postponed",
};
