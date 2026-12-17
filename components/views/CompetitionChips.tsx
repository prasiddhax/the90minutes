import { Chips } from "@/components/ui";
import type { Competition } from "@/lib/queries";

// Row of competition buttons, e.g. NFL · A Division · Women's League
export default function CompetitionChips({ comps, active, base, extra = "", allLabel }: {
  comps: Competition[];
  active?: string;
  base: string;          // e.g. "/fixtures"
  extra?: string;        // other query params to keep, e.g. "&type=assists"
  allLabel?: string;     // show an "All" chip when given
}) {
  const items = [
    ...(allLabel ? [{ href: `${base}${extra ? `?${extra.replace(/^&/, "")}` : ""}`, label: allLabel, active: !active }] : []),
    ...comps.map((c) => ({ href: `${base}?c=${c.slug}${extra}`, label: c.short_name ?? c.name, active: c.slug === active })),
  ];
  return <Chips items={items} />;
}
