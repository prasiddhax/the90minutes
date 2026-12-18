import Link from "next/link";
import Crest from "@/components/Crest";
import { FORMATIONS, type Totw } from "@/lib/hub";

// Team of the Week on a pitch, attack at the top
export default function Pitch({ totw, color }: { totw: Totw; color?: string | null }) {
  const rows = FORMATIONS[totw.formation] ?? FORMATIONS["4-3-3"];
  const bySlot = new Map(totw.slots.map((s) => [s.slot, s.player]));
  const lines: number[][] = [[0]];
  let n = 1;
  for (const count of rows) { lines.push(Array.from({ length: count }, () => n++)); }

  return (
    <div className="overflow-hidden rounded-xl" style={{ background: "linear-gradient(180deg,#1f7a3d,#17602f)" }}>
      <div className="relative flex flex-col-reverse gap-5 px-2 py-6 md:gap-7 md:py-8">
        {/* pitch markings */}
        <div aria-hidden className="pointer-events-none absolute inset-3 rounded-lg border-2 border-white/25" />
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-3 h-16 w-40 -translate-x-1/2 border-2 border-t-0 border-white/25" />
        <div aria-hidden className="pointer-events-none absolute bottom-3 left-1/2 h-16 w-40 -translate-x-1/2 border-2 border-b-0 border-white/25" />
        {lines.map((line, i) => (
          <div key={i} className="relative flex justify-around">
            {line.map((slot) => {
              const p = bySlot.get(slot);
              const star = p && totw.star?.id === p.id;
              return (
                <div key={slot} className="flex w-[72px] flex-col items-center text-center md:w-24">
                  {p ? (
                    <Link href={`/players/${p.slug}`} className="group flex flex-col items-center">
                      <span className="relative grid h-12 w-12 place-items-center overflow-hidden rounded-full border-2 bg-white bg-cover bg-top font-display font-bold text-ink md:h-16 md:w-16"
                        style={{ borderColor: star ? "#FFD23F" : color ?? "#ffffff", ...(p.photo_url ? { backgroundImage: `url(${p.photo_url})` } : {}) }}>
                        {!p.photo_url && p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                      </span>
                      <span className="mt-1 flex max-w-full items-center gap-1 rounded bg-ink/85 px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-white group-hover:underline md:text-xs">
                        {star && <span className="text-[#FFD23F]">★</span>}
                        <span className="truncate">{p.name.split(" ").slice(-1)[0]}</span>
                      </span>
                      {p.club && <span className="mt-0.5"><Crest url={p.club.crest_url} name={p.club.name} size={14} /></span>}
                    </Link>
                  ) : (
                    <span className="h-12 w-12 rounded-full border-2 border-dashed border-white/40 md:h-16 md:w-16" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
