import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

// List of every public page for Google. Rebuilt every hour so new articles get found fast.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const u = (path: string) => `${SITE.url}${path}`;
  const now = new Date();
  const [articles, clubs, players, comps, matches] = await Promise.all([
    supabase.from("articles").select("slug, published_at").eq("status", "published").order("published_at", { ascending: false }).limit(5000),
    supabase.from("clubs").select("slug, team_type, country"),
    supabase.from("players").select("slug").limit(5000),
    supabase.from("competitions").select("slug, type").eq("is_active", true),
    supabase.from("matches").select("id, slug, kickoff_at").order("kickoff_at", { ascending: false }).limit(5000),
  ]);

  const fixed: MetadataRoute.Sitemap = [
    { url: u("/"), lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: u("/news"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: u("/fixtures"), lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: u("/table"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: u("/stats"), lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: u("/clubs"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: u("/players"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: u("/auction"), lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: u("/competitions"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: u("/nepal/men"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: u("/nepal/women"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: u("/about"), changeFrequency: "yearly", priority: 0.3 },
    { url: u("/advertise"), changeFrequency: "yearly", priority: 0.3 },
    { url: u("/contact"), changeFrequency: "yearly", priority: 0.3 },
  ];

  return [
    ...fixed,
    ...(articles.data ?? []).map((a) => ({ url: u(`/news/${a.slug}`), lastModified: a.published_at ? new Date(a.published_at) : now, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...(comps.data ?? []).filter((c) => c.type !== "international").map((c) => ({ url: u(`/competitions/${c.slug}`), changeFrequency: "daily" as const, priority: 0.7 })),
    ...(clubs.data ?? []).filter((c) => c.team_type === "club" && c.country === "Nepal").map((c) => ({ url: u(`/clubs/${c.slug}`), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...(players.data ?? []).map((p) => ({ url: u(`/players/${p.slug}`), changeFrequency: "weekly" as const, priority: 0.5 })),
    ...(matches.data ?? []).map((m) => ({ url: u(`/match/${m.slug ?? m.id}`), lastModified: new Date(m.kickoff_at), changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
