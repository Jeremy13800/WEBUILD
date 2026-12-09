"use client";

import { useEffect, useRef, useState } from "react";
import { getDirection } from "../config/directions";
import { fontPairRegistry } from "../config/fonts";
import { normalizeHex } from "../utils/color";
import { contrastReports } from "../utils/theme";
import { useSimulator } from "../state/context";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { CardGroup, Group } from "../components/fields";
import { MediaPicker } from "../components/media-picker";
import type { BrandIdentity, FontPairId } from "../types";
import type { CSSProperties } from "react";
import s from "../simulator.module.css";

type ColorKey = "primary" | "secondary" | "accent";
const COLOR_LABELS: Record<ColorKey, string> = { primary: "Couleur principale", secondary: "Couleur secondaire", accent: "Couleur d'accentuation" };
const COLOR_HINTS: Record<ColorKey, string> = { primary: "Boutons, liens, accents forts", secondary: "Fonds et surfaces", accent: "Détails et touches de couleur" };

/** Sélecteur natif + saisie hexadécimale validée. L'aperçu suit en direct. */
function ColorControl({ id, label, hint, value, onCommit }: { id: ColorKey; label: string; hint: string; value: string; onCommit: (hex: string) => void }) {
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setText(value);
      setError(null);
    }
  }, [value]);

  const commit = (raw: string) => {
    setText(raw);
    const hex = normalizeHex(raw);
    if (!hex) return setError("Saisissez une couleur au format #rrggbb.");
    setError(null);
    last.current = hex;
    onCommit(hex);
  };
  return (
    <div className={s.color} data-invalid={error ? "" : undefined}>
      <span className={s.colorSwatch} style={{ background: value }}>
        <input
          type="color"
          aria-label={`${label} : sélecteur de couleur, valeur actuelle ${value}`}
          value={value}
          onChange={(e) => commit(e.target.value)}
        />
      </span>
      <span className={s.colorText}>
        <label htmlFor={`c-${id}`}>{label}</label>
        <small>{hint}</small>
        <input
          id={`c-${id}`}
          type="text"
          inputMode="text"
          spellCheck={false}
          autoComplete="off"
          maxLength={7}
          value={text}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `c-${id}-e` : undefined}
          onChange={(e) => commit(e.target.value)}
          onBlur={() => !normalizeHex(text) && (setText(value), setError(null))}
        />
      </span>
      {error && (
        <p id={`c-${id}-e`} className={s.error}>
          <TriangleAlert size={16} strokeWidth={2} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function StepIdentity() {
  const { state, dispatch } = useSimulator();
  const { config, media } = state;
  const direction = getDirection(config.direction);
  const reports = contrastReports(config.direction, config.brand);
  const patch = (p: Partial<BrandIdentity>) => dispatch({ type: "brand", patch: p });

  const custom = config.brand.paletteId === null;
  const failing = reports.filter((r) => !r.ok);

  return (
    <>
      <CardGroup<string>
        legend={`Palettes « ${direction.name} »`}
        aside={custom ? "Palette personnalisée" : `Palette ${direction.palettes.find((p) => p.id === config.brand.paletteId)?.name ?? ""}`}
        name="palette"
        value={config.brand.paletteId}
        onChange={(id) => dispatch({ type: "palette", id })}
        layout="visual"
        options={direction.palettes.map((p) => ({
          value: p.id,
          label: p.name,
          visual: (
            <span className={s.paletteVisual} aria-hidden="true">
              <i style={{ background: p.primary }} />
              <i style={{ background: p.secondary }} />
              <i style={{ background: p.accent }} />
            </span>
          ),
        }))}
      />

      <Group
        legend="Vos couleurs"
        hint={custom ? "Vos couleurs personnalisées remplacent la palette." : "Ajustez une couleur pour créer votre propre palette."}
      >
        <div className={s.colors}>
          {(Object.keys(COLOR_LABELS) as ColorKey[]).map((k) => (
            <ColorControl key={k} id={k} label={COLOR_LABELS[k]} hint={COLOR_HINTS[k]} value={config.brand[k]} onCommit={(hex) => patch({ [k]: hex })} />
          ))}
        </div>
        <button type="button" className={s.textButton} onClick={() => dispatch({ type: "resetPalette" })}>
          Réinitialiser la palette
        </button>

        <div className={s.contrast} role="status" aria-label="Contrôle de lisibilité" data-ok={failing.length === 0 || undefined}>
          {failing.length === 0 ? (
            <p className={s.contrastHead}>
              <CircleCheck size={18} strokeWidth={2} aria-hidden="true" />
              <span>
                <b>Lisible</b> — vos couleurs ressortent bien sur le fond du site.
              </span>
            </p>
          ) : (
            failing.map((r) => (
              <div key={r.field} className={s.contrastItem}>
                <p className={s.contrastHead}>
                  <TriangleAlert size={18} strokeWidth={2} aria-hidden="true" />
                  <span>
                    <b>Contraste insuffisant</b> — {r.field === "primary" ? "votre couleur principale" : "votre couleur d'accentuation"} sera difficile à lire sur le fond du site.
                  </span>
                </p>
                <small>
                  Rapport de contraste {r.ratio}:1, {r.needed}:1 recommandé.
                </small>
                {r.suggestion && (
                  <button type="button" className={s.suggestButton} onClick={() => patch({ [r.field]: r.suggestion as string })}>
                    <span className={s.suggestSwatch} style={{ background: r.suggestion } as CSSProperties} aria-hidden="true" />
                    Utiliser {r.suggestion}
                    <span className={s.srOnly}> (version plus lisible)</span>
                  </button>
                )}
              </div>
            ))
          )}
          <small>Les textes de l&apos;aperçu restent toujours lisibles : ce contrôle concerne vos couleurs de marque.</small>
        </div>
      </Group>

      <CardGroup<FontPairId>
        legend="Typographies"
        name="fontPair"
        value={config.brand.fontPair}
        onChange={(fontPair) => patch({ fontPair, paletteId: config.brand.paletteId })}
        layout="visual"
        options={fontPairRegistry.map((f) => ({
          value: f.id,
          label: f.label,
          hint: f.hint,
          visual: (
            <span className={s.specimen} aria-hidden="true">
              <span style={{ fontFamily: f.title, fontWeight: f.titleWeight, textTransform: f.titleCase, letterSpacing: f.titleTracking }}>Aa</span>
              <span style={{ fontFamily: f.title, fontWeight: f.titleWeight, textTransform: f.titleCase, letterSpacing: f.titleTracking }}>Votre titre</span>
              <span style={{ fontFamily: f.text }}>Un texte courant, clair et lisible.</span>
            </span>
          ),
        }))}
      />

      <MediaPicker
        legend="Logo"
        hint="Sans logo, le nom de votre entreprise s'affiche en texte."
        asset={media.logo}
        kind="logo"
      />
    </>
  );
}
