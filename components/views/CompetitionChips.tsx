import FilterSelect from "@/components/filters/FilterSelect";
import type { Competition } from "@/lib/queries";

const GROUP: Record<string, string> = { international: "National teams" };

// Competition picker (dropdown), e.g. NFL · A Division · Women's League
export default function CompetitionChips({ comps, active, base, extra = "", allLabel, label = "Competition", more = [] }: {
  comps: Competition[];
  active?: string;
  base: string;          // e.g. "/fixtures"
  extra?: string;        // other query params to keep, e.g. "&type=assists"
  allLabel?: string;     // show an "All" option when given
  label?: string;
  more?: { href: string; label: string; active: boolean; group?: string }[];
}) {
  const grouped = comps.some((c) => c.type === "international") || more.length > 0;
  const items = [
    ...(allLabel ? [{ href: `${base}${extra ? `?${extra.replace(/^&/, "")}` : ""}`, label: allLabel, active: !active, group: grouped ? "General" : undefined }] : []),
    ...comps.map((c) => ({ href: `${base}?c=${c.slug}${extra}`, label: c.name, active: c.slug === active, group: grouped ? GROUP[c.type] ?? "Leagues & cups" : undefined })),
    ...more,
  ];
  return <FilterSelect label={label} options={items} />;
}
