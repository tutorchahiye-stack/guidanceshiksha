/** Global 404 for URLs outside both route trees (e.g. blocked /sites/*, missing files). Needs its own html/body (no root layout). */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, display: "grid", minHeight: "100vh", placeItems: "center", textAlign: "center" }}>
        <main>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>404: Page not found</h1>
          <p style={{ margin: "0 0 20px", color: "#555" }}>The page you are looking for does not exist.</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" style={{ color: "#0B2559", fontWeight: 600 }}>Go to the home page</a>
        </main>
      </body>
    </html>
  );
}
