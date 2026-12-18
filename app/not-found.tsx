import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NotFoundBody from "@/components/NotFoundBody";

// Used for addresses that don't exist at all (no site layout around it, so it adds the header & footer itself)
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <NotFoundBody />
      <Footer />
    </div>
  );
}
