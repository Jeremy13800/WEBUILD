/** En-tête de section : titre révélé ligne par ligne, introduction à côté. */
export function Heading({ id, lines, intro }: { id: string; lines: string[]; intro?: React.ReactNode }) {
  return (
    <div className="ds-head">
      <h2 id={id} className="ds-h2" data-reveal="lines">
        {lines.map((line) => (
          <span key={line}>
            <span>{line} </span>
          </span>
        ))}
      </h2>
      {intro && (
        <div className="ds-lead ds-muted" data-reveal="up" style={{ "--delay": "140ms" } as React.CSSProperties}>
          {intro}
        </div>
      )}
    </div>
  );
}
