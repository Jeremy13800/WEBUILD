"use client";

import { memo, useId } from "react";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { Check, TriangleAlert } from "lucide-react";
import s from "../simulator.module.css";

/**
 * Composants de saisie du configurateur. Toujours des contrôles natifs
 * (input, textarea, select, radio, checkbox) : seule leur présentation change.
 */
interface FieldShell {
  label: string;
  hint?: string;
  error?: string | null;
  optional?: boolean;
  /** Affiche la mention « obligatoire » (la validation reste celle du schéma). */
  mandatory?: boolean;
}

function Label({ htmlFor, label, optional, mandatory }: { htmlFor: string; label: string; optional?: boolean; mandatory?: boolean }) {
  return (
    <label htmlFor={htmlFor}>
      {label}
      {optional && <span className={s.optional}> · facultatif</span>}
      {mandatory && <span className={s.mandatory}> · obligatoire</span>}
    </label>
  );
}

function ErrorText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className={s.error}>
      <TriangleAlert size={16} strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function TextField({ label, hint, error, optional, mandatory, ...props }: FieldShell & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const described = [hint ? `${id}-h` : "", error ? `${id}-e` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={s.field} data-invalid={error ? "" : undefined}>
      <Label htmlFor={id} label={label} optional={optional} mandatory={mandatory} />
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={described} {...props} />
      {hint && (
        <p id={`${id}-h`} className={s.hint}>
          {hint}
        </p>
      )}
      {error && <ErrorText id={`${id}-e`}>{error}</ErrorText>}
    </div>
  );
}

export function TextAreaField({ label, hint, error, optional, mandatory, maxLength, value, ...props }: FieldShell & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const described = [hint || maxLength ? `${id}-h` : "", error ? `${id}-e` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={s.field} data-invalid={error ? "" : undefined}>
      <Label htmlFor={id} label={label} optional={optional} mandatory={mandatory} />
      <textarea id={id} rows={3} maxLength={maxLength} value={value} aria-invalid={error ? true : undefined} aria-describedby={described} {...props} />
      {(hint || maxLength) && (
        <p id={`${id}-h`} className={s.hint}>
          <span>{hint}</span>
          {maxLength ? (
            <span className={s.count}>
              {String(value ?? "").length}/{maxLength}
            </span>
          ) : null}
        </p>
      )}
      {error && <ErrorText id={`${id}-e`}>{error}</ErrorText>}
    </div>
  );
}

export function SelectField({ label, error, optional, mandatory, children, ...props }: FieldShell & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={s.field} data-invalid={error ? "" : undefined}>
      <Label htmlFor={id} label={label} optional={optional} mandatory={mandatory} />
      <select id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} {...props}>
        {children}
      </select>
      {error && <ErrorText id={`${id}-e`}>{error}</ErrorText>}
    </div>
  );
}

/** Groupe titré (fieldset natif) : légende, aide facultative, information à droite (compteur…). */
export function Group({ legend, hint, aside, children, className }: { legend: string; hint?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <fieldset className={`${s.group}${className ? ` ${className}` : ""}`}>
      <legend>
        <span>{legend}</span>
        {aside && <span className={s.legendAside}>{aside}</span>}
      </legend>
      {hint && <p className={s.hint}>{hint}</p>}
      {children}
    </fieldset>
  );
}

/** Choix exclusifs (radios natifs) présentés en pastilles. */
export function ChipGroup<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string;
  name: string;
  value: T;
  options: readonly { value: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <Group legend={legend}>
      <div className={s.chips}>
        {options.map((o) => (
          <label key={o.value} className={s.chip}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>
              {o.label}
              {o.hint && <small>{o.hint}</small>}
            </span>
          </label>
        ))}
      </div>
    </Group>
  );
}

export interface CardOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
  icon?: ReactNode;
  /** Contenu visuel riche (miniature, échantillon) placé avant le libellé. */
  visual?: ReactNode;
}

/**
 * Cartes de sélection exclusives : de vrais boutons radio, regroupés et
 * nommés par leur libellé. L'état sélectionné ne repose jamais sur la seule
 * couleur (bordure renforcée + marque cochée dans la découpe d'angle).
 */
function CardGroupImpl<T extends string>({
  legend,
  hint,
  aside,
  name,
  value,
  options,
  onChange,
  layout = "tile",
}: {
  legend: string;
  hint?: ReactNode;
  aside?: ReactNode;
  name: string;
  value: T | null;
  options: readonly CardOption<T>[];
  onChange: (v: T) => void;
  layout?: "tile" | "row" | "visual";
}) {
  return (
    <Group legend={legend} hint={hint} aside={aside}>
      <div className={s.cards} data-layout={layout}>
        {options.map((o) => (
          <label key={o.value} className={s.card} data-selected={value === o.value || undefined}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            {o.visual}
            {o.icon && <span className={s.cardIcon}>{o.icon}</span>}
            <span className={s.cardText}>
              <span className={s.cardLabel}>{o.label}</span>
              {o.hint && <small>{o.hint}</small>}
            </span>
            <span className={s.cardMark} aria-hidden="true">
              <Check size={13} strokeWidth={3} />
            </span>
          </label>
        ))}
      </div>
    </Group>
  );
}

/** Mémoïsé : une frappe ailleurs dans l'étape ne redessine pas toutes les cartes. */
export const CardGroup = memo(CardGroupImpl) as typeof CardGroupImpl;

/** Option à cocher (case native) présentée en carte : icône, libellé, aide, badge. */
export function CheckRow({
  checked,
  onChange,
  label,
  hint,
  badge,
  icon,
  disabled,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  hint?: string;
  badge?: string;
  icon?: ReactNode;
  disabled?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={s.checkRow} data-checked={checked || undefined} data-disabled={disabled || undefined}>
      <label>
        <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} />
        <span className={s.box} aria-hidden="true">
          <Check size={14} strokeWidth={3} />
        </span>
        {icon && <span className={s.checkIcon}>{icon}</span>}
        <span className={s.checkText}>
          <span>{label}</span>
          {hint && <small>{hint}</small>}
        </span>
        {badge && <span className={s.badge}>{badge}</span>}
      </label>
      {children}
    </div>
  );
}

/** Information discrète (aide, confidentialité) avec icône. */
export function Note({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <p className={s.note}>
      {icon}
      <span>{children}</span>
    </p>
  );
}
