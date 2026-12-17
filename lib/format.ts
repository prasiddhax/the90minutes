// Kick-off time in Nepal time, e.g. "SAT 4:15 PM"
export function formatKickoff(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kathmandu",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  })
    .format(new Date(iso))
    .replace(",", "")
    .toUpperCase();
}

// Database status -> what the Match Card shows
export function cardStatus(status: string): "upcoming" | "live" | "finished" {
  if (status === "finished") return "finished";
  if (status === "live" || status === "halftime") return "live";
  return "upcoming";
}