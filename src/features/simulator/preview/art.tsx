import { useState, type CSSProperties } from "react";
import type { DemoPhoto } from "../config/demo-photos";
import type { HeroFocus, MediaAsset } from "../types";

/**
 * Visuel de démonstration : composition géométrique générée aux couleurs de
 * l'identité choisie. Aucune photographie tierce, aucun fichier distant.
 * Il est toujours présenté comme un exemple (voir `Example`).
 */
export function Visual({ seed = 0, className }: { seed?: number; className?: string }) {
  const s = ((seed % 6) + 6) % 6;
  const id = `v${s}`;
  return (
    <svg className={className} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--sp-surface)" />
          <stop offset="1" stopColor="color-mix(in srgb, var(--sp-primary) 22%, var(--sp-surface))" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${id}-g)`} />
      {s === 0 && (
        <>
          <circle cx="260" cy="120" r="86" fill="var(--sp-accent)" opacity="0.9" />
          <rect y="190" width="400" height="110" fill="var(--sp-primary)" />
          <rect y="190" width="400" height="14" fill="var(--sp-accent)" opacity="0.5" />
        </>
      )}
      {s === 1 && (
        <>
          <polygon points="0,300 0,120 400,0 400,300" fill="var(--sp-primary)" opacity="0.92" />
          <polygon points="0,300 0,210 400,110 400,300" fill="var(--sp-accent)" opacity="0.85" />
          <polygon points="0,300 0,270 400,220 400,300" fill="var(--sp-surface)" opacity="0.9" />
        </>
      )}
      {s === 2 && (
        <>
          <path d="M110 300V150a90 90 0 0 1 180 0v150z" fill="var(--sp-primary)" />
          <circle cx="200" cy="96" r="34" fill="var(--sp-accent)" />
          <rect x="0" y="262" width="400" height="38" fill="var(--sp-accent)" opacity="0.5" />
        </>
      )}
      {s === 3 && (
        <>
          {[0, 1, 2, 3].flatMap((r) =>
            [0, 1, 2, 3, 4].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={20 + c * 74}
                y={20 + r * 68}
                width="62"
                height="56"
                fill={(r + c) % 3 === 0 ? "var(--sp-primary)" : (r + c) % 3 === 1 ? "var(--sp-accent)" : "var(--sp-surface)"}
                opacity={(r + c) % 3 === 2 ? 0.8 : 0.95}
              />
            )),
          )}
        </>
      )}
      {s === 4 && (
        <>
          <circle cx="90" cy="250" r="230" fill="none" stroke="var(--sp-primary)" strokeWidth="30" opacity="0.9" />
          <circle cx="90" cy="250" r="160" fill="none" stroke="var(--sp-accent)" strokeWidth="26" />
          <circle cx="90" cy="250" r="96" fill="var(--sp-primary)" opacity="0.8" />
        </>
      )}
      {s === 5 && (
        <>
          <path d="M0 170c60-40 110 30 200-10s150-30 200 6v134H0z" fill="var(--sp-accent)" opacity="0.9" />
          <path d="M0 215c80-36 130 28 220-4s130-24 180 4v85H0z" fill="var(--sp-primary)" />
          <circle cx="310" cy="70" r="34" fill="var(--sp-primary)" opacity="0.85" />
        </>
      )}
      <rect width="400" height="300" fill={`url(#${id}-shade)`} />
    </svg>
  );
}

const POSITION: Record<HeroFocus, string> = { top: "50% 15%", center: "50% 50%", bottom: "50% 85%" };

const FOCUS_Y: Record<HeroFocus, string | null> = { top: "15%", center: null, bottom: "85%" };

/**
 * Photographie du visiteur (locale) en priorité, puis visuel sectoriel de
 * démonstration, puis visuel géométrique d'exemple.
 */
export function Photo({
  asset,
  demo,
  small = false,
  seed,
  focus = "center",
  className,
}: {
  asset?: MediaAsset | null;
  demo?: DemoPhoto | null;
  small?: boolean;
  seed?: number;
  focus?: HeroFocus;
  className?: string;
}) {
  // Visuel sectoriel qui n'a pas pu être chargé : repli sur le visuel géométrique.
  const [failed, setFailed] = useState<string | null>(null);
  const demoSrc = demo ? (small ? demo.srcSmall : demo.src) : null;
  if (asset) {
    // Object URL local : next/image ne s'applique pas.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={asset.url} alt="" decoding="async" style={{ objectFit: "cover", objectPosition: POSITION[focus] } as CSSProperties} />;
  }
  if (demo && demoSrc && demoSrc !== failed) {
    return (
      // Fichier statique optimisé (WebP) ; la mise à l'échelle du cadre rend next/image inutile.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className={className}
        src={demoSrc}
        width={small ? 800 : demo.width}
        height={small ? 450 : demo.height}
        alt=""
        decoding="async"
        onError={() => setFailed(demoSrc)}
        data-demo-photo={demo.id}
        style={{ objectFit: "cover", objectPosition: `${demo.focus.x} ${FOCUS_Y[focus] ?? demo.focus.y}` } as CSSProperties}
      />
    );
  }
  return <Visual seed={seed} className={className} />;
}

/** Marque un bloc comme exemple : il sera remplacé par les vrais contenus du projet. */
export function Example({ children = "Exemple" }: { children?: string }) {
  return <span data-example="">{children}</span>;
}
