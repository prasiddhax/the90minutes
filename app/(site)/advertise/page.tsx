import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Advertise with us", alternates: { canonical: "/advertise" } };

// Edit this text any time
export default function Page() {
  return (
    <main className="mx-auto max-w-3xl px-4 md:px-6">
      <PageTitle title="Advertise with us" />
      <p className="mt-4 text-lg leading-8">Reach Nepali football fans on match days. We offer homepage and match-page ad slots, sponsored match coverage and social media partnerships. Get in touch for rates.</p>
      <p className="mt-6 text-lg">Email: <a className="text-brand-dark underline" href="mailto:theninetymedia@gmail.com">theninetymedia@gmail.com</a></p>
    </main>
  );
}
