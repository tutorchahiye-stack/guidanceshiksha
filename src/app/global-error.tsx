"use client";

/** Last-resort error boundary (replaces the root layout, so it renders its own html/body). */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, display: "grid", minHeight: "100vh", placeItems: "center", textAlign: "center" }}>
        <main>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ margin: "0 0 20px", color: "#555" }}>Please try again in a moment.</p>
          <button type="button" onClick={() => reset()} style={{ padding: "10px 20px", borderRadius: 8, border: 0, background: "#0B2559", color: "#fff", fontWeight: 600, cursor: "pointer" }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
