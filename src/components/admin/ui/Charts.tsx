"use client";
/** Lightweight inline-SVG charts (no chart library). */
import { useState } from "react";

export function LineChart({ series, labels, height = 200 }: { series: { name: string; color: string; data: number[] }[]; labels: string[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600, H = height, pl = 30, pr = 8, pt = 10, pb = 22;
  const n = labels.length;
  const max = Math.max(1, ...series.flatMap((s) => s.data));
  const top = Math.ceil(max / 10) * 10;
  const x = (i: number) => pl + (i * (W - pl - pr)) / Math.max(1, n - 1);
  const y = (v: number) => pt + (1 - v / top) * (H - pt - pb);
  const ticks = [0, 0.5, 1].map((f) => Math.round(top * f));
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-3 text-[12px]">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5"><span style={{ width: 10, height: 3, background: s.color, borderRadius: 2 }} />{s.name}</span>
        ))}
        {hover !== null && (
          <span className="a-muted ml-auto">{labels[hover]}: {series.map((s) => `${s.name} ${s.data[hover]}`).join(" / ")}</span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Trend chart: ${series.map((s) => s.name).join(", ")} over ${n} days`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.min(n - 1, Math.max(0, Math.round(((px - pl) / (W - pl - pr)) * (n - 1)))));
        }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} stroke="var(--a-border)" strokeWidth="1" />
            <text x={pl - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="var(--a-muted)">{t}</text>
          </g>
        ))}
        {[0, Math.floor(n / 2), n - 1].map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize="10" fill="var(--a-muted)">{labels[i]}</text>
        ))}
        {series.map((s) => (
          <g key={s.name}>
            <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={s.data.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
            {hover !== null && <circle cx={x(hover)} cy={y(s.data[hover])} r="3.5" fill={s.color} />}
          </g>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pt} y2={H - pb} stroke="var(--a-muted)" strokeDasharray="3 3" />}
      </svg>
    </div>
  );
}

export function Funnel({ stages }: { stages: { stage: string; count: number }[] }) {
  const top = stages[0]?.count || 1;
  return (
    <ol className="m-0 flex list-none flex-col gap-2 p-0">
      {stages.map((s, i) => {
        const pct = Math.round((s.count / top) * 100);
        const step = i > 0 && stages[i - 1].count > 0 ? Math.round((s.count / stages[i - 1].count) * 100) : 0;
        return (
          <li key={s.stage}>
            <div className="mb-0.5 flex justify-between gap-2 text-[12.5px]">
              <span className="font-medium">{s.stage}</span>
              <span className="a-muted">{s.count.toLocaleString("en-IN")}{i > 0 && stages[i - 1].count > 0 && ` (${step}% of prev)`}</span>
            </div>
            <div style={{ background: "var(--a-surface2)", borderRadius: 6, height: 10 }}>
              <div style={{ width: `${pct}%`, height: "100%", borderRadius: 6, background: "var(--a-accent)", opacity: 1 - i * 0.14 }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function BarList({ items, color = "var(--a-accent)" }: { items: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-0.5 flex justify-between text-[12.5px]"><span>{i.label}</span><span className="a-muted">{i.value}</span></div>
          <div style={{ background: "var(--a-surface2)", borderRadius: 6, height: 6 }}><div style={{ width: `${(i.value / max) * 100}%`, height: "100%", background: color, borderRadius: 6 }} /></div>
        </li>
      ))}
    </ul>
  );
}
