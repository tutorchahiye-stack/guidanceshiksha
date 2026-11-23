import Link from "next/link";
import NotFoundBeacon from "@/components/pages/NotFoundBeacon";

export default function SiteNotFound() {
  return (
    <section>
      <NotFoundBeacon />
      <div className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
        <h1>Page not found</h1>
        <p style={{ margin: "12px 0 24px" }}>The page you are looking for does not exist or has moved.</p>
        <Link className="btn" href="/">Back to home</Link>
      </div>
    </section>
  );
}
