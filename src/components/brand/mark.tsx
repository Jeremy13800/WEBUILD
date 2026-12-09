/**
 * Symbole de l'assemblage : deux pièces séparées par une coupe en marche,
 * verrouillées par une clef. Les pièces prennent la couleur du texte ;
 * `gap` doit reprendre la couleur du fond pour détourer la clef.
 */
export const MARK_PIECES = ["M0 0H100V20L50 32V48L0 60Z", "M0 69L50 57V41L100 29V100H0Z"] as const;

export function Mark({
  className,
  gap = "var(--graphite)",
  keyColor = "var(--key)",
}: {
  className?: string;
  gap?: string;
  keyColor?: string;
}) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      {MARK_PIECES.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
      <rect x="35" y="29.5" width="30" height="30" fill={keyColor} stroke={gap} strokeWidth="6" />
    </svg>
  );
}
