const TZ = "Asia/Kathmandu";

// "SAT 4:15 PM" in Nepal time
export function formatKickoff(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", minute: "2-digit" })
    .format(new Date(iso))
    .replace(",", "")
    .toUpperCase();
}

// "Saturday 19 December"
export function formatDay(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
}

// "19 Dec 2026"
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

// "Mar 2026"
export function formatMonth(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, month: "short", year: "numeric" }).format(new Date(iso));
}

// "35 min ago", "3 hours ago", "Yesterday", or a date
export function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  if (hours < 48) return "Yesterday";
  return formatDate(iso);
}

export type CardStatus = "upcoming" | "live" | "finished" | "postponed";

// Database status -> what the Match Card shows
export function cardStatus(status: string): CardStatus {
  if (status === "finished") return "finished";
  if (status === "live" || status === "halftime") return "live";
  if (status === "postponed") return "postponed";
  return "upcoming";
}

// "Kathmandu Rayzrs FC" -> "kathmandu-rayzrs-fc"
export function slugify(text: string) {
  return text.toLowerCase().trim().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Pull the video id out of any YouTube link
export function youtubeId(url: string | null | undefined) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export const EVENT_LABEL: Record<string, string> = {
  goal: "Goal",
  own_goal: "Own goal",
  penalty: "Penalty goal",
  yellow: "Yellow card",
  red: "Red card",
  sub: "Substitution",
};
