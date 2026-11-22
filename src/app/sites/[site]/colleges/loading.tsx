import "@/styles/colleges.css";

/** Skeleton rows shown while the colleges directory loads on client navigation. */
export default function Loading() {
  return (
    <div className="cx-wrap" style={{ paddingTop: 24 }} aria-busy="true" aria-label="Loading colleges">
      <div className="cx-sk">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div>
    </div>
  );
}
