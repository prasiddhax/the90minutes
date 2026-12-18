import { supabase } from "@/lib/supabase";
import type { ArticleRow, ClubRef, Competition } from "@/lib/queries";

export type Totw = {
  id: number; season_id: number; title: string; formation: string; note: string | null; published: boolean; created_at: string;
  star: { id: number; name: string; slug: string; photo_url: string | null } | null;
  slots: { slot: number; player: { id: number; name: string; slug: string; photo_url: string | null; club: ClubRef | null } }[];
};

// Rows of the pitch, goalkeeper first. Numbers = players in each line, defence → attack.
export const FORMATIONS: Record<string, number[]> = {
  "4-3-3": [4, 3, 3], "4-4-2": [4, 4, 2], "4-2-3-1": [4, 2, 3, 1], "3-5-2": [3, 5, 2], "3-4-3": [3, 4, 3], "5-3-2": [5, 3, 2], "4-1-4-1": [4, 1, 4, 1],
};
export const slotLabel = (formation: string, slot: number) => {
  if (slot === 0) return "GK";
  const rows = FORMATIONS[formation] ?? FORMATIONS["4-3-3"];
  let i = slot - 1;
  for (let r = 0; r < rows.length; r++) {
    if (i < rows[r]) return r === 0 ? "DEF" : r === rows.length - 1 ? "FWD" : "MID";
    i -= rows[r];
  }
  return "";
};

export async function getHub(hubSlug: string) {
  const { data } = await supabase.from("competitions").select("*").eq("hub_slug", hubSlug).eq("is_active", true).maybeSingle();
  return data as Competition | null;
}

export async function getFeaturedCompetitions() {
  const { data } = await supabase.from("competitions").select("*").eq("featured", true).eq("is_active", true).order("sort_order");
  return (data ?? []) as Competition[];
}

const TOTW = `id, season_id, title, formation, note, published, created_at,
  star:players!totw_star_id_fkey(id, name, slug, photo_url),
  slots:totw_slots(slot, player:players(id, name, slug, photo_url, club:clubs!players_club_id_fkey(id, name, slug, crest_url)))`;

export async function getTotwList(seasonId: number) {
  const { data } = await supabase.from("totw").select(TOTW).eq("season_id", seasonId).eq("published", true).order("created_at", { ascending: false });
  return (data ?? []) as unknown as Totw[];
}

export async function getCompArticles(comp: Competition, limit = 6) {
  const LIST = "id, title, slug, standfirst, category, cover_url, published_at";
  const { data } = await supabase.from("articles").select(LIST).eq("status", "published")
    .or(`competition_id.eq.${comp.id},category.eq."${comp.name.replace(/"/g, "")}"`)
    .order("published_at", { ascending: false }).limit(limit);
  return (data ?? []) as ArticleRow[];
}

export async function getChampions(competitionId: number) {
  const { data } = await supabase.from("seasons").select("id, name, champion:clubs!seasons_champion_club_id_fkey(id, name, slug, crest_url)")
    .eq("competition_id", competitionId).not("champion_club_id", "is", null).order("id", { ascending: false });
  return (data ?? []) as unknown as { id: number; name: string; champion: ClubRef }[];
}

export async function getCompAuction(competitionId: number) {
  const { data } = await supabase.from("auctions").select("name, slug, status, starts_at").eq("competition_id", competitionId).eq("is_active", true)
    .in("status", ["upcoming", "live"]).order("starts_at", { ascending: false }).limit(1);
  return ((data ?? [])[0] ?? null) as { name: string; slug: string; status: string; starts_at: string | null } | null;
}

export async function getClubsByIds(ids: number[]) {
  if (!ids.length) return [];
  const { data } = await supabase.from("clubs").select("id, name, slug, crest_url").in("id", ids).order("name");
  return (data ?? []) as ClubRef[];
}
