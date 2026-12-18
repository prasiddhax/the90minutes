import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Tells search engines what to crawl — everything public, nothing in the admin
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/search"] }],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
