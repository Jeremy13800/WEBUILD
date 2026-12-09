"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Monitor, Smartphone, Tablet, X, type LucideIcon } from "lucide-react";
import { useSimulator } from "../state/context";
import type { DeviceId } from "../types";
import { exampleCount, resolveContent } from "../utils/resolve";
import { DEVICES, PreviewViewport } from "./preview-viewport";
import s from "../simulator.module.css";

const ORDER: DeviceId[] = ["desktop", "tablet", "mobile"];
const DEVICE_ICONS: Record<DeviceId, LucideIcon> = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };

/** Sélecteur de format : radios natifs en contrôle segmenté (icône, nom, largeur simulée). */
function DeviceSwitch({ device, onChange, name }: { device: DeviceId; onChange: (d: DeviceId) => void; name: string }) {
  return (
    <fieldset className={s.deviceSwitch}>
      <legend className={s.srOnly}>Format d&apos;écran</legend>
      {ORDER.map((id) => {
        const Glyph = DEVICE_ICONS[id];
        return (
          <label key={id} title={`${DEVICES[id].label}, ${DEVICES[id].width} px`}>
            <input type="radio" name={name} checked={device === id} onChange={() => onChange(id)} />
            <span>
              <Glyph size={17} strokeWidth={1.9} aria-hidden="true" />
              <span className={s.deviceName}>{DEVICES[id].label}</span>
              <small>{DEVICES[id].width} px</small>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

export function PreviewPanel({ active }: { active: boolean }) {
  const { state, dispatch } = useSimulator();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const examples = exampleCount(resolveContent(state.config));

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
      // showModal focalise le premier contrôle (un format) : on place le focus sur « Fermer ».
      requestAnimationFrame(() => closeRef.current?.focus());
    }
    if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <section className={s.previewPanel} aria-label="Aperçu de votre site">
      <div className={s.toolbar}>
        <p className={s.live}>
          <span className={s.liveDot} aria-hidden="true" />
          <span>Aperçu en direct</span>
          <small>{examples > 0 ? `${examples} contenu${examples > 1 ? "s" : ""} d'exemple` : "Contenus personnalisés"}</small>
        </p>
        <DeviceSwitch device={state.device} onChange={(device) => dispatch({ type: "device", device })} name="device" />
        <button ref={triggerRef} type="button" className={s.toolButton} onClick={() => setOpen(true)}>
          <Maximize2 size={16} strokeWidth={2} aria-hidden="true" />
          <span className={s.toolButtonLabel}>Aperçu agrandi</span>
        </button>
      </div>
      <PreviewViewport config={state.config} media={state.media} device={state.device} active={active && !open} label="Aperçu du site, défilement possible" />

      <dialog
        ref={dialogRef}
        className={s.fullscreen}
        aria-label="Aperçu agrandi"
        onClose={() => {
          setOpen(false);
          triggerRef.current?.focus();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        {open && (
          <div className={s.fullscreenInner}>
            <div className={s.toolbar}>
              <p className={s.live}>
                <span className={s.liveDot} aria-hidden="true" />
                <span>Aperçu agrandi</span>
              </p>
              <DeviceSwitch device={state.device} onChange={(device) => dispatch({ type: "device", device })} name="device-full" />
              <button ref={closeRef} type="button" className={s.toolButton} onClick={() => setOpen(false)}>
                <X size={16} strokeWidth={2} aria-hidden="true" />
                <span>Fermer l&apos;aperçu</span>
              </button>
            </div>
            <PreviewViewport config={state.config} media={state.media} device={state.device} label="Aperçu agrandi du site, défilement possible" />
          </div>
        )}
      </dialog>
    </section>
  );
}
