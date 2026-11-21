/** Demo QR pattern (deterministic from a seed) – same as the original; connect a real verification service later. */
export function QrCode({ seed }: { seed: string }) {
  let s = 7;
  for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const bit = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s >>> 24) & 1; };
  const n = 25;
  const finder = (x: number, y: number): boolean | null => {
    const q = [[0, 0], [18, 0], [0, 18]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
    if (!q) return null;
    const d = Math.max(Math.abs(x - q[0] - 3), Math.abs(y - q[1] - 3));
    return d === 3 || d <= 1;
  };
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = finder(x, y);
    if (v === null ? bit() : v) cells.push({ x, y });
  }
  return (
    <svg viewBox="0 0 25 25" width="96" height="96" shapeRendering="crispEdges" role="img" aria-label="QR code">
      {cells.map(({ x, y }) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)}
    </svg>
  );
}
