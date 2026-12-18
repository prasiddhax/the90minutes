// Row shapes the admin screens work with
export type AClub = { id: number; name: string; short_name: string | null; slug: string; crest_url: string | null; team_type: "club" | "national"; gender: string; country: string | null };
export type AComp = { id: number; name: string; slug: string; short_name: string | null; type: string; gender: string; sort_order: number; is_active: boolean; logo_url: string | null;
  hub_slug?: string | null; featured?: boolean; brand_color?: string | null; cover_url?: string | null; intro?: string | null };
export type ASeason = { id: number; competition_id: number; name: string; slug: string; starts_at: string | null; is_current: boolean; champion_club_id?: number | null };
export type AMatch = {
  id: number; season_id: number; round: number | null; kickoff_at: string; venue: string | null;
  status: "scheduled" | "live" | "halftime" | "finished" | "postponed"; minute: number | null;
  home_score: number; away_score: number; highlights_url: string | null; stream_url: string | null; ticket_url: string | null;
  period: import("@/lib/clock").Period; period_started_at: string | null; clock_offset: number;
  home_pens: number | null; away_pens: number | null; stage: string | null;
  slug: string | null; round_name: string | null; stage_id: number | null; group_id: number | null;
  added_1h: number | null; added_2h: number | null; added_et1: number | null; added_et2: number | null;
  home_keeper_id: number | null; away_keeper_id: number | null;
  season?: { id: number; name: string; competition: { id: number; name: string; short_name: string | null } };
  home_club_id: number; away_club_id: number;
  home?: AClub; away?: AClub;
};
export type APlayer = { id: number; name: string; slug: string; number: number | null; position: string | null; club_id: number | null };
export type AEvent = {
  id: number; match_id: number; minute: number; extra_minute: number | null; type: "goal" | "own_goal" | "penalty" | "yellow" | "red" | "sub";
  club_id: number | null; player_id: number | null; assist_player_id: number | null; description: string | null;
};

export const STATUS_LABEL: Record<AMatch["status"], string> = {
  scheduled: "Not started", live: "Live", halftime: "Half time", finished: "Full time", postponed: "Postponed",
};

export type AStage = { id: number; season_id: number; name: string; type: "league" | "groups" | "knockout" | "friendly"; sort_order: number; qualify_count: number; relegate_count: number };
export type AGroup = { id: number; stage_id: number; name: string; sort_order: number };
