import { supabase } from "@/lib/supabase";
import type { ClubRef } from "@/lib/queries";

export type Auction = {
  id: number; name: string; slug: string; starts_at: string | null; status: "upcoming" | "live" | "done";
  purse: number; max_squad: number; current_lot_id: number | null; is_active: boolean;
};
export type Lot = {
  id: number; auction_id: number; player_id: number | null; name: string; position: string | null; photo_url: string | null;
  from_club: string | null; base_price: number; status: "pending" | "sold" | "unsold"; club_id: number | null;
  price: number | null; sold_at: string | null; featured: boolean; sort_order: number;
  club: ClubRef | null; player: { slug: string; photo_url: string | null } | null;
};
export type PurseRow = { club: ClubRef; purse: number; spent: number; left: number; count: number; lots: Lot[] };

// Rupees → "Rs 18 lakh", "Rs 1.25 crore", "Rs 75,000"
export function npr(n: number | null | undefined) {
  if (n == null) return "—";
  const trim = (x: number) => (Math.round(x * 100) / 100).toString();
  if (n >= 1_00_00_000) return `Rs ${trim(n / 1_00_00_000)} crore`;
  if (n >= 1_00_000) return `Rs ${trim(n / 1_00_000)} lakh`;
  return `Rs ${n.toLocaleString("en-IN")}`;
}
export const lakhToRs = (l: string | number) => Math.round(Number(l) * 1_00_000);
export const rsToLakh = (n: number | null | undefined) => (n == null ? "" : String(Math.round((n / 1_00_000) * 100) / 100));

const LOT = "*, club:clubs!auction_lots_club_id_fkey(id, name, slug, crest_url), player:players(slug, photo_url)";

export async function getAuction(slug?: string) {
  let q = supabase.from("auctions").select("*").eq("is_active", true);
  q = slug ? q.eq("slug", slug) : q.order("starts_at", { ascending: false, nullsFirst: false }).limit(1);
  const { data } = await q;
  return ((data ?? [])[0] ?? null) as Auction | null;
}

export async function getAuctions() {
  const { data } = await supabase.from("auctions").select("*").eq("is_active", true).order("starts_at", { ascending: false, nullsFirst: false });
  return (data ?? []) as Auction[];
}

export async function getAuctionData(a: Auction) {
  const [lots, clubs, votes, guesses] = await Promise.all([
    supabase.from("auction_lots").select(LOT).eq("auction_id", a.id).order("sort_order").order("id"),
    supabase.from("auction_clubs").select("purse, club:clubs(id, name, slug, crest_url)").eq("auction_id", a.id),
    supabase.from("auction_votes").select("lot_id, club_id, lot:auction_lots!inner(auction_id)").eq("lot.auction_id", a.id),
    supabase.from("auction_guesses").select("guess").eq("auction_id", a.id),
  ]);
  const all = (lots.data ?? []) as unknown as Lot[];
  const sold = all.filter((l) => l.status === "sold").sort((x, y) => (y.sold_at ?? "").localeCompare(x.sold_at ?? ""));
  const unsold = all.filter((l) => l.status === "unsold");
  const pending = all.filter((l) => l.status === "pending");
  const current = all.find((l) => l.id === a.current_lot_id && l.status === "pending") ?? null;

  const purses: PurseRow[] = ((clubs.data ?? []) as unknown as { purse: number | null; club: ClubRef }[])
    .filter((r) => r.club)
    .map((r) => {
      const mine = sold.filter((l) => l.club_id === r.club.id);
      const spent = mine.reduce((s, l) => s + (l.price ?? 0), 0);
      const purse = r.purse ?? a.purse;
      return { club: r.club, purse, spent, left: purse ? purse - spent : 0, count: mine.length, lots: mine };
    })
    .sort((x, y) => y.spent - x.spent || x.club.name.localeCompare(y.club.name));

  // votes per lot → club counts
  const tally = new Map<number, Map<number, number>>();
  for (const v of (votes.data ?? []) as { lot_id: number; club_id: number }[]) {
    const m = tally.get(v.lot_id) ?? new Map<number, number>();
    m.set(v.club_id, (m.get(v.club_id) ?? 0) + 1);
    tally.set(v.lot_id, m);
  }
  const guessList = ((guesses.data ?? []) as { guess: number }[]).map((g) => g.guess);

  return { all, sold, unsold, pending, current, purses, tally, guessList };
}

export async function getLot(id: number) {
  const { data } = await supabase.from("auction_lots").select(`${LOT}, auction:auctions(name, slug)`).eq("id", id).maybeSingle();
  return data as (Lot & { auction: { name: string; slug: string } }) | null;
}
