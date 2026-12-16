import Link from "next/link";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * « La clef » — action principale du site : un seul bouton, dont la dernière
 * cellule est séparée du libellé par la marche. Styles : styles/system.css.
 */
function KeyContent({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="key-cta__label">{children}</span>
      <span className="key-cta__key" aria-hidden="true">
        <svg className="key-cta__seam" viewBox="0 0 12 68" preserveAspectRatio="none">
          <path
            d="M10 -1V30H2V69"
            fill="none"
            stroke="var(--seam, var(--graphite))"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <svg className="key-cta__arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M3 12h17M13 5l7 7-7 7" />
        </svg>
      </span>
    </>
  );
}

type Variant = { compact?: boolean; ink?: boolean; className?: string };

const classes = ({ compact, ink, className }: Variant) =>
  cn("key-cta", compact && "key-cta--compact", ink && "key-cta--ink", className);

export function KeyLink({
  href,
  children,
  onClick,
  external,
  ...variant
}: Variant & { href: string; children: React.ReactNode; onClick?: () => void; external?: boolean }) {
  // Un autre site s'ouvre dans un nouvel onglet, et le bouton le dit aux lecteurs d'écran.
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes(variant)} onClick={onClick}>
        <KeyContent>
          {children}
          <span className="sr-only"> (nouvel onglet)</span>
        </KeyContent>
      </a>
    );
  }
  return (
    <Link href={href} className={classes(variant)} onClick={onClick}>
      <KeyContent>{children}</KeyContent>
    </Link>
  );
}

export function KeyButton({
  children,
  compact,
  ink,
  className,
  ...props
}: Variant & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={classes({ compact, ink, className })}>
      <KeyContent>{children}</KeyContent>
    </button>
  );
}
