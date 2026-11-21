/** FAQ / accordion built on native <details> (no client JS, keyboard accessible). */
export function Accordion({ items, className = "" }: { items: { q: string; a: string }[]; className?: string }) {
  return (
    <div className={`faq ${className}`.trim()}>
      {items.map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
