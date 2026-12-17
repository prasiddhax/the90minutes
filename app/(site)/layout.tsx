import Header from "@/components/Header";
import Footer from "@/components/Footer";

// Every public page gets the red nav bar and the footer.
// The folder name in brackets "(site)" groups pages without changing their address.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  );
}
