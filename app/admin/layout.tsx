import { Suspense } from "react";
import type { Metadata } from "next";
import AdminShell from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

// The admin runs entirely in the browser (it needs your login), so it's wrapped in Suspense.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-ink-soft">Loading…</div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
