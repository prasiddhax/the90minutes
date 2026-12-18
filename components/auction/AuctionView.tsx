import Link from "next/link";
import Crest from "@/components/Crest";
import Countdown from "@/components/Countdown";
import ShareButtons from "@/components/ShareButtons";
import AuctionLive from "@/components/auction/AuctionLive";
import WhoBuys from "@/components/auction/WhoBuys";
import PriceGuess from "@/components/auction/PriceGuess";
import { Empty, Section, Tabs } from "@/components/ui";
import { getAuctionData, npr, type Auction, type Lot } from "@/lib/auction";
import { timeAgo } from "@/lib/format";

const photoOf = (l: Lot) => l.photo_url ?? l.player?.photo_url ?? null;

function Photo({ lot, size = 56 }: { lot: Lot; size?: number }) {
  const src = photoOf(lot);
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-md bg-line bg-cover bg-top font-display font-bold text-ink-soft"
      style={{ width: size, height: size, ...(src ? { backgroundImage: `url(${src})` } : {}) }}>
      {!src && lot.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
    </span>
  );
}

function PlayerName({ lot }: { lot: Lot }) {
  return lot.player ? <Link href={`/players/${lot.player.slug}`} className="hover:underline">{lot.name}</Link> : <>{lot.name}</>;
}

export default async function AuctionView({ auction, base, club, view }: { auction: Auction; base: string; club?: string; view?: string }) {
  const { all, sold, unsold, pending, current, purses, tally, guessList } = await getAuctionData(auction);
  const clubs = purses.map((p) => p.club);
  const spent = sold.reduce((s, l) => s + (l.price ?? 0), 0);
  const topPrice = sold.reduce((m, l) => Math.max(m, l.price ?? 0), 0);
  const record = [...sold].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  const bargains = sold.filter((l) => l.base_price > 0 && l.price != null).sort((a, b) => (a.price! / a.base_price) - (b.price! / b.base_price) || (b.base_price - a.base_price)).slice(0, 5);
  const votesFor = (id: number) => Object.fromEntries(tally.get(id) ?? new Map());
  const featured = pending.filter((l) => l.featured && l.id !== current?.id);
  const picked = purses.find((p) => p.club.slug === club);
  const tab = view === "squads" ? "squads" : view === "unsold" ? "unsold" : "feed";
  const statusText = auction.status === "live" ? "Live now" : auction.status === "done" ? "Completed" : "Coming up";

  return (
    <>
      <AuctionLive auctionId={auction.id} />

      {/* ---------- Hero ---------- */}
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
          <p className="flex items-center gap-2 label-caps">
            {auction.status === "live" && <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />}
            <span className={auction.status === "live" ? "text-brand" : "opacity-70"}>{statusText}</span>
          </p>
          <h1 className="mt-2 font-display text-[44px] font-bold uppercase leading-[0.95] md:text-[72px]">{auction.name}</h1>
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-white/10 sm:grid-cols-4">
            {[
              ["Players sold", String(sold.length)],
              ["Total spent", spent ? npr(spent) : "—"],
              ["Top price", topPrice ? npr(topPrice) : "—"],
              ["Still to go", String(pending.length)],
            ].map(([k, v]) => (
              <div key={k} className="bg-ink px-4 py-3">
                <p className="label-caps opacity-60">{k}</p>
                <p className="mt-1 font-display text-2xl font-bold md:text-3xl">{v}</p>
              </div>
            ))}
          </div>

          {auction.status === "upcoming" && auction.starts_at && (
            <div className="mt-6"><Countdown target={auction.starts_at} title="Until the auction starts" compact /></div>
          )}

          {/* Now on the block */}
          {auction.status === "live" && (
            <div className="mt-6 rounded-xl border border-white/15 bg-white/5 p-4 md:p-6">
              <p className="label-caps text-brand">Now on the block</p>
              {current ? (
                <div className="mt-3 grid gap-5 md:grid-cols-[auto_1fr_1.2fr] md:items-center">
                  <Photo lot={current} size={110} />
                  <div>
                    <p className="font-display text-4xl font-bold uppercase leading-none">{current.name}</p>
                    <p className="mt-2 text-sm opacity-70">{[current.position, current.from_club && `from ${current.from_club}`].filter(Boolean).join(" · ")}</p>
                    <p className="mt-3 label-caps opacity-60">Base price</p>
                    <p className="font-display text-2xl font-semibold">{npr(current.base_price)}</p>
                  </div>
                  {clubs.length > 0 && <WhoBuys lotId={current.id} clubs={clubs} initial={votesFor(current.id)} open dark />}
                </div>
              ) : (
                <p className="mt-2 opacity-70">Waiting for the next player…</p>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {/* Before the auction: polls and guesses */}
        {auction.status === "upcoming" && (
          <div className="mt-8 grid gap-6 md:grid-cols-[1fr_360px]">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase">Who will buy them?</h2>
              {featured.length === 0 ? <div className="mt-3"><Empty text="The big names go up here before the auction." /></div> : (
                <div className="mt-3 space-y-4">
                  {featured.map((l) => (
                    <div key={l.id} className="rounded-lg border border-line bg-surface p-4">
                      <div className="mb-3 flex items-center gap-3">
                        <Photo lot={l} size={48} />
                        <div className="min-w-0">
                          <p className="font-display text-xl font-semibold leading-tight"><PlayerName lot={l} /></p>
                          <p className="text-sm text-ink-soft">{[l.position, l.from_club, `Base ${npr(l.base_price)}`].filter(Boolean).join(" · ")}</p>
                        </div>
                      </div>
                      <WhoBuys lotId={l.id} clubs={clubs} initial={votesFor(l.id)} open />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <aside className="space-y-4">
              <PriceGuess auctionId={auction.id} count={guessList.length} />
              <ShareButtons title={auction.name} />
            </aside>
          </div>
        )}

        {/* After: how close were the fans? */}
        {auction.status === "done" && topPrice > 0 && guessList.length > 0 && (() => {
          const avg = guessList.reduce((a, b) => a + b, 0) / guessList.length;
          const close = guessList.filter((g) => Math.abs(g - topPrice) <= topPrice * 0.1).length;
          return (
            <div className="mt-8 rounded-lg border border-line bg-surface p-5">
              <p className="label-caps text-ink-soft">Fans&apos; top-price guess</p>
              <p className="mt-1 text-lg">Fans guessed <b>{npr(Math.round(avg))}</b> on average. The real top price was <b>{npr(topPrice)}</b>. <b>{close}</b> of {guessList.length} fans were within 10%.</p>
            </div>
          );
        })()}

        <div className="mt-8 md:grid md:grid-cols-[1fr_400px] md:gap-10">
          <div>
            <Tabs items={[
              { href: `${base}`, label: "Live feed", active: tab === "feed" },
              { href: `${base}?view=squads${club ? `&club=${club}` : ""}`, label: "Squads", active: tab === "squads" },
              { href: `${base}?view=unsold`, label: `Unsold (${unsold.length})`, active: tab === "unsold" },
            ]} />

            {tab === "feed" && (
              sold.length + unsold.length === 0 ? <div className="mt-4"><Empty text={auction.status === "upcoming" ? "Every sale appears here live on auction day." : "No players sold yet."} /></div> : (
                <ol className="mt-2 divide-y divide-line">
                  {[...sold, ...unsold.filter((u) => u.sold_at)].sort((a, b) => (b.sold_at ?? "").localeCompare(a.sold_at ?? "")).map((l) => (
                    <li key={l.id} className="flex items-center gap-3 py-3">
                      <Photo lot={l} size={52} />
                      <div className="min-w-0 flex-1">
                        <p className={`label-caps ${l.status === "sold" ? "text-brand" : "text-ink-soft"}`}>{l.status === "sold" ? "Sold" : "Unsold"}{l.sold_at ? ` · ${timeAgo(l.sold_at)}` : ""}</p>
                        <p className="truncate font-display text-xl font-semibold leading-tight"><PlayerName lot={l} /></p>
                        <p className="flex items-center gap-1.5 truncate text-sm text-ink-soft">
                          {l.club ? <><Crest url={l.club.crest_url} name={l.club.name} size={14} /> {l.club.name}</> : l.position ?? ""}
                        </p>
                      </div>
                      {l.status === "sold" && (
                        <Link href={`${base}/lot/${l.id}`} className="text-right">
                          <p className="font-display text-xl font-bold">{npr(l.price)}</p>
                          <p className="text-xs text-ink-soft">Base {npr(l.base_price)}</p>
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              )
            )}

            {tab === "squads" && (
              <div className="mt-4">
                <div className="flex flex-wrap gap-2">
                  {purses.map((p) => (
                    <Link key={p.club.id} href={`${base}?view=squads&club=${p.club.slug}`} scroll={false}
                      className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm ${p.club.slug === club ? "border-ink bg-ink text-white" : "border-line bg-surface hover:border-ink-soft"}`}>
                      <Crest url={p.club.crest_url} name={p.club.name} size={16} /> {p.club.name}
                    </Link>
                  ))}
                </div>
                {!picked ? <p className="mt-4 text-ink-soft">Pick a club to see who they bought.</p> : (
                  <div className="mt-4 rounded-lg border border-line bg-surface">
                    <div className="flex items-center gap-3 border-b border-line p-4">
                      <Crest url={picked.club.crest_url} name={picked.club.name} size={40} />
                      <div className="flex-1">
                        <Link href={`/clubs/${picked.club.slug}`} className="font-display text-2xl font-bold uppercase hover:underline">{picked.club.name}</Link>
                        <p className="text-sm text-ink-soft">{picked.count} signed · spent {npr(picked.spent)}{picked.purse ? ` · ${npr(picked.left)} left` : ""}</p>
                      </div>
                    </div>
                    {picked.lots.length === 0 ? <p className="p-4 text-ink-soft">No signings yet.</p> : (
                      ["Goalkeeper", "Defender", "Midfielder", "Forward", ""].map((pos) => {
                        const list = picked.lots.filter((l) => (pos ? l.position === pos : !["Goalkeeper", "Defender", "Midfielder", "Forward"].includes(l.position ?? "")));
                        if (!list.length) return null;
                        return (
                          <div key={pos || "other"} className="border-b border-line p-4 last:border-0">
                            <p className="mb-2 label-caps text-ink-soft">{pos ? `${pos}s` : "Other"}</p>
                            {list.map((l) => (
                              <p key={l.id} className="flex justify-between py-1"><span><PlayerName lot={l} /></span><span className="font-display font-semibold">{npr(l.price)}</span></p>
                            ))}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === "unsold" && (
              unsold.length === 0 ? <div className="mt-4"><Empty text="No unsold players." /></div> : (
                <ul className="mt-2 divide-y divide-line">
                  {unsold.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 py-3">
                      <Photo lot={l} size={44} />
                      <div className="flex-1"><p className="font-semibold"><PlayerName lot={l} /></p><p className="text-sm text-ink-soft">{[l.position, l.from_club].filter(Boolean).join(" · ")}</p></div>
                      <p className="text-sm text-ink-soft">Base {npr(l.base_price)}</p>
                    </li>
                  ))}
                </ul>
              )
            )}
          </div>

          {/* ---------- Sidebar ---------- */}
          <aside className="mt-10 space-y-8 md:mt-0">
            <Section title="Club purses">
              {purses.length === 0 ? <Empty text="Clubs appear here once added to the auction." /> : (
                <div className="space-y-3">
                  {purses.map((p) => {
                    const pct = p.purse ? Math.min(100, Math.round((p.spent / p.purse) * 100)) : 0;
                    return (
                      <Link key={p.club.id} href={`${base}?view=squads&club=${p.club.slug}`} scroll={false} className="block rounded-lg border border-line bg-surface p-3 hover:border-ink-soft">
                        <div className="flex items-center gap-2">
                          <Crest url={p.club.crest_url} name={p.club.name} size={22} />
                          <span className="flex-1 truncate font-semibold">{p.club.name}</span>
                          <span className="text-sm text-ink-soft">{p.count}{auction.max_squad ? `/${auction.max_squad}` : ""} players</span>
                        </div>
                        {p.purse > 0 && (
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${pct > 90 ? "bg-brand" : "bg-ink"}`} style={{ width: `${pct}%` }} /></div>
                        )}
                        <div className="mt-1.5 flex justify-between text-xs">
                          <span>Spent <b>{npr(p.spent)}</b></span>
                          {p.purse > 0 && <span className="text-ink-soft">Left <b className="text-ink">{npr(p.left)}</b></span>}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </Section>

            {record.length > 0 && (
              <Section title="Most expensive">
                <ol className="space-y-2">
                  {record.slice(0, 10).map((l, i) => (
                    <li key={l.id}>
                      <Link href={`${base}/lot/${l.id}`} className="flex items-center gap-3 hover:opacity-80">
                        <span className={`w-6 font-display text-xl font-bold ${i === 0 ? "text-brand" : "text-ink-soft"}`}>{i + 1}</span>
                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{l.name}</span>
                          <span className="flex items-center gap-1 text-xs text-ink-soft">{l.club && <Crest url={l.club.crest_url} name={l.club.name} size={12} />}{l.club?.name}</span></span>
                        <span className="font-display text-lg font-bold">{npr(l.price)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </Section>
            )}

            {bargains.length > 0 && (
              <Section title="Bargains">
                <p className="-mt-2 mb-2 text-xs text-ink-soft">Sold closest to their base price</p>
                <ul className="space-y-2 text-sm">
                  {bargains.map((l) => (
                    <li key={l.id} className="flex justify-between gap-2"><span className="truncate"><b>{l.name}</b> · {l.club?.name}</span><span className="shrink-0">{npr(l.price)}</span></li>
                  ))}
                </ul>
              </Section>
            )}

            {all.length === 0 && <p className="text-sm text-ink-soft">Player list coming soon.</p>}
          </aside>
        </div>
      </div>
    </>
  );
}
