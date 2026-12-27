import { Footer } from "../components/Footer";
import { Header } from "../components/Header";
import "../style.css";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <Header />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
