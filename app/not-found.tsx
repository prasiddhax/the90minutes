import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <p className="font-display text-[96px] font-bold leading-none text-brand">90+4&apos;</p>
        <h1 className="mt-2 font-display text-[40px] font-bold uppercase">Page not found</h1>
        <p className="mt-2 max-w-sm text-ink-soft">The ref has blown the final whistle on this page. It may have moved or never existed.</p>
        <Link href="/" className="mt-6 rounded-lg bg-ink px-6 py-3 label-caps text-white">Back to home</Link>
      </main>
      <Footer />
    </div>
  );
}
