"use client";

import { useEffect, useRef } from "react";
import s from "../simulator.module.css";

/** Confirmation modale native (focus piégé, fermeture à Échap, focus restitué). */
export function ConfirmDialog({ open, title, text, confirmLabel, onConfirm, onCancel }: { open: boolean; title: string; text: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);
  return (
    <dialog ref={ref} className={s.confirm} aria-labelledby="confirm-title" onClose={onCancel}>
      {open && (
        <div>
          <p id="confirm-title" className={s.confirmTitle}>
            {title}
          </p>
          <p>{text}</p>
          <div className={s.formActions}>
            <button type="button" className={s.dangerButton} onClick={onConfirm}>
              {confirmLabel}
            </button>
            <button type="button" className={s.ghostButton} onClick={onCancel} autoFocus>
              Annuler
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
