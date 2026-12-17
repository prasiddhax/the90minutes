import Link from "next/link";
import Crest from "@/components/Crest";
import { Empty } from "@/components/ui";
import type { LeaderRow } from "@/lib/queries";

export default function LeadersList({ rows, compact = false }: { rows: LeaderRow[]; compact?: boolean }) {
  if (rows.length === 0) return <Empty text="Stats appear once match events are entered." />;
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      {rows.map((r, i) => (
        <Link key={r.player.id} href={`/players/${r.player.slug}`} className={`flex items-center gap-3 border-b border-line px-4 last:border-b-0 hover:bg-page ${compact ? "py-2.5" : "py-3"} ${i === 0 && !compact ? "bg-brand-subtle" : ""}`}>
          <span className="w-6 font-display text-xl font-semibold text-ink-soft">{i + 1}</span>
          {!compact && <span className="size-9 shrink-0 rounded-full bg-line bg-cover bg-center" style={r.player.photo_url ? { backgroundImage: `url(${r.player.photo_url})` } : undefined} />}
          <span className="min-w-0 flex-1">
            <span className={`block truncate font-display font-semibold leading-6 ${compact ? "text-lg" : "text-xl"}`}>{r.player.name}</span>
            <span className="flex items-center gap-1.5 text-sm text-ink-soft"><Crest url={r.club?.crest_url} name={r.club?.name ?? ""} size={14} />{r.club?.name}</span>
          </span>
          <span className={`font-display font-bold ${i === 0 && !compact ? "text-[40px]" : "text-[28px]"}`}>{r.value}</span>
        </Link>
      ))}
    </div>
  );
}
