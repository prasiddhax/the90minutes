// One place for the brand's details — used in the footer, SEO tags and pages.
export const SITE = {
  name: "The Ninety Minutes",
  shortName: "90 Minutes",
  tagline: "Every story from Nepali football.",
  description:
    "Live scores, fixtures, results, league tables, player stats and news from the Nepal Football League, A Division, women's football and the Nepal national teams.",
  // Set NEXT_PUBLIC_SITE_URL in Vercel when you connect your own domain
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://the90minutes-psi.vercel.app").replace(/\/$/, ""),
  email: "theninetymedia@gmail.com",
  twitterHandle: "@the9tyminutes",
  social: [
    { label: "Facebook", href: "https://www.facebook.com/the9tyminutes" },
    { label: "Instagram", href: "https://www.instagram.com/the9tyminutes" },
    { label: "X (Twitter)", href: "https://x.com/the9tyminutes" },
    { label: "TikTok", href: "https://www.tiktok.com/@the9tyminute" },
    { label: "YouTube", href: "https://www.youtube.com/@The9tyMinutes" },
  ],
  keywords: [
    "Nepali football", "Nepal football", "Nepal Football League", "NFL Nepal", "A Division League",
    "Nepal national football team", "Nepal women football", "live scores Nepal", "Nepal football news",
    "Nepal football fixtures", "Nepal football table", "ANFA",
  ],
};

// Puts structured data (for Google rich results) into a page
export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
