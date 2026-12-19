import { connection } from "next/server";
import { supabase } from "@/lib/supabase";

// Live counts straight from the database — never made-up numbers
export default async function SiteNumbers({ dark = false }: { dark?: boolean }) {
  await connection();
  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = supabase.from(table).select("id", { count: "exact", head: true });
    if (f) q = f(q);
    const { count: n } = await q;
    return n ?? 0;
  };
  const [clubs, players, matches, comps] = await Promise.all([
    count("clubs", (q) => q.eq("team_type", "club")),
    count("players"),
    count("matches"),
    count("competitions", (q) => q.eq("is_active", true)),
  ]);
  const items = [["Competitions", comps], ["Clubs", clubs], ["Players", players], ["Matches", matches]].filter(([, n]) => (n as number) > 0);
  if (!items.length) return null;
  return (
    <div className={`grid grid-cols-2 gap-px overflow-hidden rounded-xl md:grid-cols-4 ${dark ? "bg-white/15" : "bg-line"}`}>
      {items.map(([k, v]) => (
        <div key={k} className={`px-5 py-6 ${dark ? "bg-ink" : "bg-surface"}`}>
          <p className="font-display text-[56px] font-bold leading-none">{(v as number).toLocaleString("en-IN")}</p>
          <p className={`mt-1 label-caps ${dark ? "opacity-60" : "text-ink-soft"}`}>{k} covered</p>
        </div>
      ))}
    </div>
  );
}
