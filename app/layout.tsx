import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-barlow" });
const barlowCondensed = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-barlow-condensed" });

export const metadata: Metadata = {
  title: { default: "The 90 Minutes — Nepali football", template: "%s — The 90 Minutes" },
  description: "News, fixtures, league table and live scores from the Nepal Football League.",
  openGraph: { siteName: "The 90 Minutes", type: "website" },
};

// The public header/footer live in app/(site)/layout.tsx; the admin has its own layout.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body className="bg-page font-body text-ink antialiased">{children}</body>
    </html>
  );
}
