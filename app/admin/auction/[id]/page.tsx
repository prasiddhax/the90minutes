"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { lakhToRs, npr, rsToLakh } from "@/lib/auction";
import { AdminTitle, Btn, Card, ImageUpload, Label, Pill, Toggle, fromLocalInput, toLocalInput, useToast } from "@/components/admin/ui";

type Club = { id: number; name: string; crest_url: string | null };
type Auction = { id: number; name: string; slug: string; status: "upcoming" | "live" | "done"; starts_at: string | null; purse: number; max_squad: number; current_lot_id: number | null; is_active: boolean; competition_id?: number | null };
type Lot = { id: number; player_id: number | null; name: string; position: string | null; photo_url: string | null; from_club: string | null; base_price: number; status: "pending" | "sold" | "unsold"; club_id: number | null; price: number | null; sold_at: string | null; featured: boolean; sort_order: number };
type PlayerOpt = { id: number; name: string; position: string | null; photo_url: string | null; club: { name: string } | null };

const POS = ["Goalkeeper", "Defender", "Midfielder", "Forward"];
const EMPTY_LOT = { player_id: "", name: "", position: "", from_club: "", base: "", featured: false, photo_url: null as string | null };

export default function AuctionDesk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const auctionId = Number(id);
  const toast = useToast();
  const [a, setA] = useState<Auction | null>(null);
  const [lots, setLots] = useState<Lot[]>([]);
  const [allClubs, setAllClubs] = useState<Club[]>([]);
  const [inAuction, setInAuction] = useState<Set<number>>(new Set());
  const [players, setPlayers] = useState<PlayerOpt[]>([]);
  const [settings, setSettings] = useState({ name: "", starts: "", purse: "", squad: "", comp: "" });
  const [comps, setComps] = useState<{ id: number; name: string }[]>([]);
  const [lotForm, setLotForm] = useState(EMPTY_LOT);
  const [bulk, setBulk] = useState("");
  const [sale, setSale] = useState({ club: 0, price: "" });
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [au, lo, ac] = await Promise.all([
      supabase.from("auctions").select("*").eq("id", auctionId).single(),
      supabase.from("auction_lots").select("*").eq("auction_id", auctionId).order("sort_order").order("id"),
      supabase.from("auction_clubs").select("club_id").eq("auction_id", auctionId),
    ]);
    if (au.data) {
      const x = au.data as Auction;
      setA(x);
      setSettings({ name: x.name, starts: toLocalInput(x.starts_at), purse: rsToLakh(x.purse || null), squad: x.max_squad ? String(x.max_squad) : "", comp: x.competition_id ? String(x.competition_id) : "" });
    }
    setLots((lo.data ?? []) as Lot[]);
    setInAuction(new Set((ac.data ?? []).map((r) => r.club_id as number)));
  }, [auctionId]);

  useEffect(() => {
    load();
    supabase.from("competitions").select("id, name").order("sort_order").then(({ data }) => setComps(data ?? []));
    supabase.from("clubs").select("id, name, crest_url").eq("team_type", "club").order("name").then(({ data }) => setAllClubs((data ?? []) as Club[]));
    supabase.from("players").select("id, name, position, photo_url, club:clubs!players_club_id_fkey(name)").order("name").limit(2000).then(({ data }) => setPlayers((data ?? []) as unknown as PlayerOpt[]));
  }, [load]);

  const clubs = useMemo(() => allClubs.filter((c) => inAuction.has(c.id)), [allClubs, inAuction]);
  const current = lots.find((l) => l.id === a?.current_lot_id) ?? null;
  const spentBy = (clubId: number) => lots.filter((l) => l.status === "sold" && l.club_id === clubId).reduce((s, l) => s + (l.price ?? 0), 0);
  const countBy = (clubId: number) => lots.filter((l) => l.status === "sold" && l.club_id === clubId).length;
  const clubName = (cid: number | null) => allClubs.find((c) => c.id === cid)?.name ?? "";

  async function updateAuction(patch: Partial<Auction>, msg?: string) {
    const { error } = await supabase.from("auctions").update(patch).eq("id", auctionId);
    if (error) return toast.show(error.message, false);
    if (msg) toast.show(msg);
    load();
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    await updateAuction({ name: settings.name.trim(), starts_at: fromLocalInput(settings.starts), purse: settings.purse ? lakhToRs(settings.purse) : 0, max_squad: Number(settings.squad) || 0, ...(settings.comp || a?.competition_id !== undefined ? { competition_id: settings.comp ? Number(settings.comp) : null } : {}) }, "Settings saved");
  }

  async function toggleClub(cid: number, on: boolean) {
    const { error } = on
      ? await supabase.from("auction_clubs").insert({ auction_id: auctionId, club_id: cid })
      : await supabase.from("auction_clubs").delete().eq("auction_id", auctionId).eq("club_id", cid);
    if (error) return toast.show(error.message, false);
    load();
  }

  async function addLot(e: React.FormEvent) {
    e.preventDefault();
    const p = players.find((x) => String(x.id) === lotForm.player_id);
    const name = (lotForm.name || p?.name || "").trim();
    if (!name) return toast.show("Pick a player or type a name", false);
    const { error } = await supabase.from("auction_lots").insert({
      auction_id: auctionId, player_id: p?.id ?? null, name,
      position: lotForm.position || p?.position || null,
      from_club: lotForm.from_club || p?.club?.name || null,
      photo_url: lotForm.photo_url, base_price: lotForm.base ? lakhToRs(lotForm.base) : 0,
      featured: lotForm.featured, sort_order: lots.length,
    });
    if (error) return toast.show(error.message, false);
    toast.show(`${name} added`);
    setLotForm(EMPTY_LOT);
    load();
  }

  // Paste lines like: Anjan Bista, Forward, 10
  async function addBulk() {
    const rows = bulk.split("\n").map((l) => l.split(/[,\t]/).map((x) => x.trim())).filter((r) => r[0]);
    if (!rows.length) return;
    const { error } = await supabase.from("auction_lots").insert(rows.map((r, i) => {
      const match = players.find((p) => p.name.toLowerCase() === r[0].toLowerCase());
      const pos = POS.find((x) => x.toLowerCase().startsWith((r[1] ?? "").toLowerCase().slice(0, 3))) ?? (r[1] || match?.position || null);
      return { auction_id: auctionId, name: r[0], player_id: match?.id ?? null, position: r[1] ? pos : match?.position ?? null, base_price: r[2] ? lakhToRs(r[2]) : 0, from_club: r[3] || match?.club?.name || null, sort_order: lots.length + i };
    }));
    if (error) return toast.show(error.message, false);
    toast.show(`${rows.length} players added`);
    setBulk("");
    load();
  }

  async function putOnBlock(l: Lot) {
    setSale({ club: 0, price: rsToLakh(l.base_price) });
    await updateAuction({ current_lot_id: l.id, ...(a?.status === "upcoming" ? { status: "live" as const } : {}) });
  }

  async function markSold() {
    if (!current || !sale.club) return toast.show("Pick the club that bought him", false);
    const price = lakhToRs(sale.price || "0");
    if (!price) return toast.show("Enter the price", false);
    const purse = a?.purse ?? 0;
    if (purse && spentBy(sale.club) + price > purse && !confirm(`${clubName(sale.club)} would go over their purse. Sell anyway?`)) return;
    setBusy(true);
    const { error } = await supabase.from("auction_lots").update({ status: "sold", club_id: sale.club, price, sold_at: new Date().toISOString() }).eq("id", current.id);
    if (!error) await supabase.from("auctions").update({ current_lot_id: null }).eq("id", auctionId);
    setBusy(false);
    if (error) return toast.show(error.message, false);
    toast.show(`SOLD: ${current.name} → ${clubName(sale.club)} for ${npr(price)}`);
    setSale({ club: 0, price: "" });
    load();
  }

  async function markUnsold() {
    if (!current) return;
    setBusy(true);
    await supabase.from("auction_lots").update({ status: "unsold", club_id: null, price: null, sold_at: new Date().toISOString() }).eq("id", current.id);
    await supabase.from("auctions").update({ current_lot_id: null }).eq("id", auctionId);
    setBusy(false);
    toast.show(`${current.name} unsold`);
    load();
  }

  async function undo(l: Lot) {
    if (!confirm(`Undo ${l.name}'s ${l.status === "sold" ? "sale" : "unsold"}? He goes back to the waiting list.`)) return;
    await supabase.from("auction_lots").update({ status: "pending", club_id: null, price: null, sold_at: null }).eq("id", l.id);
    load();
  }

  async function removeLot(l: Lot) {
    if (!confirm(`Remove ${l.name} from this auction?`)) return;
    await supabase.from("auction_lots").delete().eq("id", l.id);
    load();
  }

  async function toggleFeatured(l: Lot) {
    await supabase.from("auction_lots").update({ featured: !l.featured }).eq("id", l.id);
    load();
  }

  if (!a) return <p className="text-ink-soft">Loading…</p>;
  const pending = lots.filter((l) => l.status === "pending" && l.id !== current?.id && (!filter || l.name.toLowerCase().includes(filter.toLowerCase())));
  const done = lots.filter((l) => l.status !== "pending").sort((x, y) => (y.sold_at ?? "").localeCompare(x.sold_at ?? ""));
  const priceRs = lakhToRs(sale.price || "0");

  return (
    <>
      <AdminTitle title={a.name}>
        <Link href={`/auction/${a.slug}`} target="_blank" className="rounded-md border border-line bg-surface px-4 py-2.5 label-caps hover:border-ink">View live page ↗</Link>
      </AdminTitle>

      {/* Status */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="label-caps text-ink-soft">Status:</span>
        {(["upcoming", "live", "done"] as const).map((s) => (
          <Btn key={s} kind={a.status === s ? (s === "live" ? "primary" : "dark") : "outline"} onClick={() => updateAuction({ status: s, ...(s === "done" ? { current_lot_id: null } : {}) }, `Auction is now ${s === "upcoming" ? "upcoming" : s === "live" ? "LIVE" : "finished"}`)}>
            {s === "upcoming" ? "Coming up" : s === "live" ? "● Live" : "Finished"}
          </Btn>
        ))}
        <span className="ml-2 text-sm text-ink-soft">Fans can vote and guess only while it&apos;s &quot;Coming up&quot;.</span>
      </div>

      {/* ---------- Auction desk ---------- */}
      <Card className="mb-4 border-2 border-ink">
        <p className="label-caps text-brand">On the block</p>
        {!current ? (
          <p className="mt-2 text-ink-soft">Pick a player from the waiting list below and press <b>Put on block</b>.</p>
        ) : (
          <div className="mt-2">
            <div className="flex flex-wrap items-baseline gap-3">
              <p className="font-display text-4xl font-bold uppercase leading-none">{current.name}</p>
              <p className="text-ink-soft">{[current.position, current.from_club, `Base ${npr(current.base_price)}`].filter(Boolean).join(" · ")}</p>
            </div>
            <p className="mt-4 mb-2 label-caps text-ink-soft">Bought by</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {clubs.map((c) => {
                const left = a.purse ? a.purse - spentBy(c.id) : null;
                const full = a.max_squad > 0 && countBy(c.id) >= a.max_squad;
                const cant = left != null && priceRs > left;
                return (
                  <button key={c.id} type="button" onClick={() => setSale({ ...sale, club: c.id })}
                    className={`rounded-lg border-2 p-2.5 text-left transition ${sale.club === c.id ? "border-brand bg-brand-subtle" : "border-line hover:border-ink-soft"} ${full || cant ? "opacity-50" : ""}`}>
                    <span className="block truncate font-semibold">{c.name}</span>
                    <span className="text-xs text-ink-soft">{left != null ? `${npr(left)} left` : `${npr(spentBy(c.id))} spent`} · {countBy(c.id)}{a.max_squad ? `/${a.max_squad}` : ""}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <Label label="Final price (lakh)">
                <input className="field w-40 font-display text-2xl" inputMode="decimal" value={sale.price} onChange={(e) => setSale({ ...sale, price: e.target.value.replace(/[^0-9.]/g, "") })} />
              </Label>
              <p className="pb-3 text-sm text-ink-soft">= {npr(priceRs)}</p>
              <div className="ml-auto flex gap-2">
                <Btn type="button" onClick={markUnsold} disabled={busy}>Unsold</Btn>
                <Btn type="button" kind="primary" className="px-8 text-lg" onClick={markSold} disabled={busy || !sale.club}>SOLD</Btn>
              </div>
            </div>
          </div>
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <div className="space-y-4">
          <Card title={`Waiting list (${lots.filter((l) => l.status === "pending").length})`}>
            <input className="field mb-3" placeholder="Find player…" value={filter} onChange={(e) => setFilter(e.target.value)} />
            {pending.length === 0 && <p className="text-ink-soft">No players waiting. Add them on the right.</p>}
            <div className="divide-y divide-line">
              {pending.map((l) => (
                <div key={l.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <span className="min-w-[160px] flex-1">
                    <span className="font-semibold">{l.name}</span>{l.featured && <span className="ml-2"><Pill text="Poll" tone="green" /></span>}
                    <span className="block text-sm text-ink-soft">{[l.position, l.from_club, `Base ${npr(l.base_price)}`].filter(Boolean).join(" · ")}</span>
                  </span>
                  <button className="text-sm text-ink-soft hover:text-ink" onClick={() => toggleFeatured(l)}>{l.featured ? "Remove poll" : "Add fan poll"}</button>
                  <button className="text-sm text-brand-dark hover:underline" onClick={() => removeLot(l)}>Remove</button>
                  <Btn kind="dark" onClick={() => putOnBlock(l)}>Put on block</Btn>
                </div>
              ))}
            </div>
          </Card>

          <Card title={`Sold & unsold (${done.length})`}>
            {done.length === 0 && <p className="text-ink-soft">Nothing yet.</p>}
            <div className="divide-y divide-line">
              {done.map((l) => (
                <div key={l.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <Pill text={l.status} tone={l.status === "sold" ? "red" : "grey"} />
                  <span className="flex-1"><b>{l.name}</b>{l.status === "sold" && <> → {clubName(l.club_id)} · {npr(l.price)}</>}</span>
                  <a href={`/api/auction-card/${l.id}?download=1`} className="text-sm text-ink-soft hover:text-ink">Card 4:5</a>
                  <a href={`/api/auction-card/${l.id}?size=story&download=1`} className="text-sm text-ink-soft hover:text-ink">Story</a>
                  <button className="text-sm text-brand-dark hover:underline" onClick={() => undo(l)}>Undo</button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Add a player">
            <form onSubmit={addLot} className="space-y-3">
              <Label label="Player already on the site" hint="Their club updates automatically when sold">
                <select className="field" value={lotForm.player_id} onChange={(e) => setLotForm({ ...lotForm, player_id: e.target.value })}>
                  <option value="">— New player (type name below) —</option>
                  {players.map((p) => <option key={p.id} value={p.id}>{p.name}{p.club ? ` (${p.club.name})` : ""}</option>)}
                </select>
              </Label>
              {!lotForm.player_id && <Label label="Name"><input className="field" value={lotForm.name} onChange={(e) => setLotForm({ ...lotForm, name: e.target.value })} /></Label>}
              <div className="grid grid-cols-2 gap-3">
                <Label label="Position">
                  <select className="field" value={lotForm.position} onChange={(e) => setLotForm({ ...lotForm, position: e.target.value })}>
                    <option value="">—</option>{POS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </Label>
                <Label label="Base price (lakh)"><input className="field" inputMode="decimal" value={lotForm.base} onChange={(e) => setLotForm({ ...lotForm, base: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="5" /></Label>
              </div>
              <Label label="Last club (optional)"><input className="field" value={lotForm.from_club} onChange={(e) => setLotForm({ ...lotForm, from_club: e.target.value })} /></Label>
              {!lotForm.player_id && (
                <ImageUpload label="Photo (optional)" value={lotForm.photo_url} onChange={(v) => setLotForm({ ...lotForm, photo_url: v })} folder="auction"
                  guide={{ size: "1080 × 1350 px", ratio: "4:5 portrait", format: "JPG", weight: "under 500 KB", tip: "Head and shoulders, face in the top third — it becomes the share card background." }} />
              )}
              <Toggle label="Fan poll: “Who will buy him?”" value={lotForm.featured} onChange={(v) => setLotForm({ ...lotForm, featured: v })} />
              <Btn kind="dark" className="w-full">Add to auction</Btn>
            </form>
          </Card>

          <Card title="Add many at once">
            <p className="mb-2 text-sm text-ink-soft">One per line: <b>Name, Position, Base (lakh), Last club</b></p>
            <textarea className="field h-32 font-mono text-sm" value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"Anjan Bista, Forward, 10, Machhindra FC\nKiran Chemjong, Goalkeeper, 8"} />
            <Btn type="button" className="mt-2 w-full" onClick={addBulk}>Add all</Btn>
          </Card>

          <Card title="Settings">
            <form onSubmit={saveSettings} className="space-y-3">
              <Label label="Name"><input className="field" value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} /></Label>
              <Label label="Starts (Nepal time)"><input className="field" type="datetime-local" value={settings.starts} onChange={(e) => setSettings({ ...settings, starts: e.target.value })} /></Label>
              <div className="grid grid-cols-2 gap-3">
                <Label label="Purse per club (lakh)"><input className="field" inputMode="decimal" value={settings.purse} onChange={(e) => setSettings({ ...settings, purse: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="No limit" /></Label>
                <Label label="Max players"><input className="field" inputMode="numeric" value={settings.squad} onChange={(e) => setSettings({ ...settings, squad: e.target.value.replace(/\D/g, "") })} placeholder="No limit" /></Label>
              </div>
              <Label label="Competition" hint="The auction shows on that competition's hub page">
                <select className="field" value={settings.comp} onChange={(e) => setSettings({ ...settings, comp: e.target.value })}>
                  <option value="">— None —</option>
                  {comps.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Label>
              <Btn kind="dark" className="w-full">Save settings</Btn>
            </form>
            <p className="mt-5 mb-2 label-caps text-ink-soft">Clubs taking part</p>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {allClubs.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={inAuction.has(c.id)} onChange={(e) => toggleClub(c.id, e.target.checked)} /> {c.name}
                </label>
              ))}
            </div>
          </Card>
        </div>
      </div>
      {toast.node}
    </>
  );
}
