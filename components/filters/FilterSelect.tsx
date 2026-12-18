"use client";
import { useRouter } from "next/navigation";

export type Opt = { href: string; label: string; active: boolean; group?: string };

// Labelled dropdown that navigates on change — used for competition, gender, club…
export default function FilterSelect({ label, options }: { label: string; options: Opt[] }) {
  const router = useRouter();
  const current = options.find((o) => o.active)?.href ?? options[0]?.href;
  const groups = [...new Set(options.map((o) => o.group ?? ""))];
  const render = (list: Opt[]) => list.map((o) => <option key={o.href} value={o.href}>{o.label}</option>);
  return (
    <label className="relative flex min-w-0 flex-col rounded-lg border border-line bg-surface px-3 pb-1.5 pt-1 transition focus-within:border-ink hover:border-ink-soft">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">{label}</span>
      <select
        value={current}
        onChange={(e) => router.push(e.target.value, { scroll: false })}
        className="w-full cursor-pointer appearance-none truncate bg-transparent pr-6 font-display text-base font-semibold uppercase tracking-wide text-ink outline-none"
      >
        {groups.length > 1
          ? groups.map((g) => (g ? <optgroup key={g} label={g}>{render(options.filter((o) => o.group === g))}</optgroup> : render(options.filter((o) => !o.group))))
          : render(options)}
      </select>
      <svg aria-hidden className="pointer-events-none absolute bottom-2.5 right-3 h-3 w-3 text-ink-soft" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 4l4 4 4-4" /></svg>
    </label>
  );
}
