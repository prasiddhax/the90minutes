import type { Metadata, Viewport } from "next";
import { SITE, jsonLd } from "@/lib/site";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-barlow" });
const barlowCondensed = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-barlow-condensed" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — Nepali football news, live scores & tables`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: SITE.keywords,
  authors: [{ name: SITE.name, url: SITE.url }],
  creator: SITE.name,
  publisher: SITE.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: SITE.name, locale: "en_GB", url: "/", title: SITE.name, description: SITE.description },
  twitter: { card: "summary_large_image", site: SITE.twitterHandle, creator: SITE.twitterHandle },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  category: "sports",
};

export const viewport: Viewport = { themeColor: "#FF4A44", width: "device-width", initialScale: 1 };

// Tells Google who we are (name, logo, social profiles)
const ORG = {
  "@context": "https://schema.org",
  "@type": "NewsMediaOrganization",
  name: SITE.name,
  url: SITE.url,
  logo: `${SITE.url}/icon.png`,
  email: SITE.email,
  sameAs: SITE.social.map((s) => s.href),
};

// The public header/footer live in app/(site)/layout.tsx; the admin has its own layout.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body className="bg-page font-body text-ink antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ORG)} />
        {children}
      </body>
    </html>
  );
}
