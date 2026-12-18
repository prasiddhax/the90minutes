import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "About The Ninety Minutes", alternates: { canonical: "/about" } };

// Edit this text any time
export default function Page() {
  return (
    <main className="mx-auto max-w-3xl px-4 md:px-6">
      <PageTitle title="About The Ninety Minutes" />
      <p className="mt-4 text-lg leading-8">The Ninety Minutes is an independent football media brand covering the Nepal Football League and Nepali football — news, live scores, fixtures, the league table and the stories behind the clubs and players.</p>
      <p className="mt-6 text-lg">Email: <a className="text-brand-dark underline" href="mailto:theninetymedia@gmail.com">theninetymedia@gmail.com</a></p>
    </main>
  );
}
