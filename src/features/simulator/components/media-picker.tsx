"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, Lock, RefreshCw, Trash2, Undo2, Upload } from "lucide-react";
import { useSimulator } from "../state/context";
import { MEDIA_LIMITS } from "../utils/media";
import type { DemoPhoto } from "../config/demo-photos";
import type { MediaAsset } from "../types";
import s from "../simulator.module.css";

const ACCEPT = "image/jpeg,image/png,image/webp";

function Drop({ id, multiple, busy, onFiles, children, size = "regular" }: { id: string; multiple?: boolean; busy: boolean; onFiles: (f: File[]) => void; children: React.ReactNode; size?: "regular" | "compact" }) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return (
    <label
      htmlFor={id}
      className={s.drop}
      data-size={size}
      data-busy={busy || undefined}
      data-over={over || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        disabled={busy}
        onChange={(e) => {
          onFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <span className={s.dropIcon} aria-hidden="true">
        {multiple ? <ImagePlus size={22} strokeWidth={1.75} /> : <Upload size={22} strokeWidth={1.75} />}
      </span>
      <span className={s.dropText}>
        <b>{busy ? "Préparation de l'image…" : children}</b>
        <small>JPEG, PNG ou WebP · 5 Mo maximum · reste sur votre appareil</small>
      </span>
    </label>
  );
}

function Errors() {
  const { mediaErrors, clearMediaErrors } = useSimulator();
  if (mediaErrors.length === 0) return null;
  return (
    <div className={s.mediaErrors} role="alert">
      <ul>
        {mediaErrors.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
      <button type="button" className={s.textButton} onClick={clearMediaErrors}>
        Fermer
      </button>
    </div>
  );
}

/** Logo ou photographie principale : un seul fichier, remplaçable et supprimable. */
export function MediaPicker({ legend, hint, asset, kind, demo = null }: { legend: string; hint: string; asset: MediaAsset | null; kind: "logo" | "hero"; demo?: DemoPhoto | null }) {
  const id = useId();
  const { setSingle, removeSingle, mediaBusy } = useSimulator();
  const shown = asset ? "personal" : demo ? "demo" : "none";
  return (
    <fieldset className={s.group}>
      <legend>
        <span>{legend}</span>
        {shown !== "none" && <span className={s.legendAside}>{shown === "personal" ? "Votre fichier" : "Visuel de démonstration"}</span>}
      </legend>
      <p className={s.hint}>{hint}</p>
      <div className={s.media} data-kind={kind} data-state={shown}>
        {asset && (
          <div className={s.mediaPreview} data-kind={kind}>
            {/* Object URL local. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset.url} alt={`${legend} importé : ${asset.name}`} />
            <span className={s.mediaName}>{asset.name}</span>
          </div>
        )}
        {!asset && demo && (
          <div className={s.mediaPreview} data-kind={kind} data-demo-visual={demo.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={demo.srcSmall} alt={`Visuel de démonstration : ${demo.label}`} />
            <span className={s.mediaTag}>Visuel illustratif · généré par IA</span>
          </div>
        )}
        <div className={s.mediaActions}>
          <Drop id={id} busy={mediaBusy} size={shown === "none" ? "regular" : "compact"} onFiles={(f) => f[0] && setSingle(kind, f[0])}>
            {asset ? "Remplacer le fichier" : demo ? "Importer ma photographie" : kind === "logo" ? "Déposez votre logo ou parcourez vos fichiers" : "Choisir un fichier ou le déposer ici"}
          </Drop>
          {asset && (
            <button type="button" className={s.textButton} onClick={() => removeSingle(kind)}>
              {kind === "hero" && demo ? <Undo2 size={16} strokeWidth={2} aria-hidden="true" /> : <Trash2 size={16} strokeWidth={2} aria-hidden="true" />}
              {kind === "hero" && demo ? "Revenir au visuel de démonstration" : `Supprimer ${kind === "logo" ? "le logo" : "la photographie"}`}
            </button>
          )}
        </div>
      </div>
      <Errors />
    </fieldset>
  );
}

export function ExtrasPicker({ extras }: { extras: MediaAsset[] }) {
  const id = useId();
  const { addExtras, replaceExtra, removeExtra, mediaBusy } = useSimulator();
  const room = MEDIA_LIMITS.maxExtras - extras.length;
  return (
    <fieldset className={s.group}>
      <legend>
        <span>Photographies complémentaires</span>
        <span className={s.legendAside}>
          {extras.length}/{MEDIA_LIMITS.maxExtras}
        </span>
      </legend>
      <p className={s.hint}>Galerie, réalisations, présentation : jusqu&apos;à {MEDIA_LIMITS.maxExtras} images.</p>
      {extras.length > 0 ? (
        <ul className={s.extras}>
          {extras.map((m, i) => (
            <li key={m.id}>
              {/* Object URL local. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={`Photographie ${i + 1} : ${m.name}`} />
              <span className={s.extraIndex} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={s.extraActions}>
                <label className={s.miniButton} title="Remplacer">
                  <input
                    type="file"
                    accept={ACCEPT}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) replaceExtra(m.id, f);
                      e.target.value = "";
                    }}
                  />
                  <RefreshCw size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Remplacer</span>
                  <span className={s.srOnly}> la photographie {i + 1}</span>
                </label>
                <button type="button" className={s.miniButton} title="Supprimer" onClick={() => removeExtra(m.id)}>
                  <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Supprimer</span>
                  <span className={s.srOnly}> la photographie {i + 1}</span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.empty}>Aucune photographie pour l&apos;instant : l&apos;aperçu affiche des visuels d&apos;exemple.</p>
      )}
      {room > 0 && (
        <Drop id={id} multiple busy={mediaBusy} size="compact" onFiles={(f) => f.length && addExtras(f)}>
          Ajouter des photographies
        </Drop>
      )}
      <Errors />
    </fieldset>
  );
}

/** Rappel de confidentialité (fonctionnement inchangé : rien n'est transmis). */
export function PrivacyNote() {
  return (
    <p className={s.note} data-tone="privacy">
      <Lock size={16} strokeWidth={2} aria-hidden="true" />
      <span>Vos photographies restent dans votre navigateur pendant la simulation et ne sont pas jointes à votre demande de devis.</span>
    </p>
  );
}
