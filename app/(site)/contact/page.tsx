import type { Metadata } from "next";
import { PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };

// Edit this text any time
export default function Page() {
  return (
    <main className="mx-auto max-w-3xl px-4 md:px-6">
      <PageTitle title="Contact" />
      <p className="mt-4 text-lg leading-8">Story tip, correction or partnership? We&apos;d love to hear from you.</p>
      <p className="mt-6 text-lg">Email: <a className="text-brand-dark underline" href="mailto:theninetymedia@gmail.com">theninetymedia@gmail.com</a></p>
    </main>
  );
}
