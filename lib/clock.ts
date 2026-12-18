// AUTOMATIC MATCH CLOCK
// The admin taps Kick off / Half time / 2nd half … and we store WHEN each period started.
// Everyone's screen then works out the minute by itself — nobody types minutes.

export type Period = "NS" | "1H" | "HT" | "2H" | "ET1" | "ETB" | "ET2" | "PEN" | "FT";

export type ClockFields = {
  period: Period;
  period_started_at: string | null;
  clock_offset: number; // seconds added/removed with "correct clock"
  added_1h?: number | null; // the 4th official's board, e.g. +3
  added_2h?: number | null;
  added_et1?: number | null;
  added_et2?: number | null;
};

// Added time announced for the period that's being played now
export function addedFor(m: ClockFields): number | null {
  const map: Partial<Record<Period, number | null | undefined>> = { "1H": m.added_1h, "2H": m.added_2h, ET1: m.added_et1, ET2: m.added_et2 };
  return map[m.period] ?? null;
}

// Where each running period starts counting from, and how long it lasts
const RUNNING: Partial<Record<Period, { base: number; length: number }>> = {
  "1H": { base: 0, length: 45 },
  "2H": { base: 45, length: 45 },
  ET1: { base: 90, length: 15 },
  ET2: { base: 105, length: 15 },
};

export const PERIOD_LABEL: Record<Period, string> = {
  NS: "Not started", "1H": "1st half", HT: "Half time", "2H": "2nd half",
  ET1: "Extra time 1", ETB: "ET break", ET2: "Extra time 2", PEN: "Penalties", FT: "Full time",
};

// Database status that goes with each period
export function statusFor(period: Period): "scheduled" | "live" | "halftime" | "finished" {
  if (period === "NS") return "scheduled";
  if (period === "HT" || period === "ETB") return "halftime";
  if (period === "FT") return "finished";
  return "live";
}

// Returns e.g. { minute: 67, extra: null, label: "67'" } or { minute: 45, extra: 2, label: "45+2'" } or { label: "HT" }
export function clockNow(m: ClockFields, now = Date.now()) {
  const run = RUNNING[m.period];
  if (run && m.period_started_at) {
    const elapsed = Math.floor((now - new Date(m.period_started_at).getTime()) / 1000 + m.clock_offset) / 60;
    const minute = run.base + Math.max(0, Math.floor(elapsed)) + 1;
    const end = run.base + run.length;
    if (minute > end) return { minute: end, extra: minute - end, label: `${end}+${minute - end}'` };
    return { minute, extra: null as number | null, label: `${minute}'` };
  }
  const label = { NS: "", HT: "HT", ETB: "ET break", PEN: "Pens", FT: "FT" }[m.period as "NS" | "HT" | "ETB" | "PEN" | "FT"] ?? "";
  const minute = m.period === "HT" ? 45 : m.period === "ETB" ? 105 : m.period === "PEN" || m.period === "FT" ? 90 : 0;
  return { minute, extra: null as number | null, label };
}
