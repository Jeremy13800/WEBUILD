"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sessionStore, writeHandoff } from "@/lib/simulation-handoff";
import { CircleCheck, Lock, Pencil } from "lucide-react";
import { directionShort, getDirection } from "../config/directions";
import { featureLabel, isAdvancedFeature } from "../config/features";
import { getFontPair } from "../config/fonts";
import { siteTypeRegistry } from "../config/sections";
import { demoPhotoFor } from "../config/demo-photos";
import { useSimulator } from "../state/context";
import { labelFor, resolveContent } from "../utils/resolve";
import { contactErrors, emptyContact } from "../schemas/quote";
import { submitQuote } from "../utils/quote-client";
import type { QuoteContact } from "../types";
import { budgetOptions, delaiOptions } from "@/data/contact-form";
import { KeyButton } from "@/components/ui/key-cta";
import { SelectField, TextAreaField, TextField } from "../components/fields";
import s from "../simulator.module.css";

export type SummaryPhase = "summary" | "form" | "done";

/** Une catégorie du projet, modifiable en un geste. */
function Tile({ title, step, children, onEdit, wide }: { title: string; step: number; children: React.ReactNode; onEdit: (step: number) => void; wide?: boolean }) {
  return (
    <div className={s.tile} data-wide={wide || undefined}>
      <dt>{title}</dt>
      <dd>
        <div className={s.tileBody}>{children}</div>
        <button type="button" className={s.editButton} onClick={() => onEdit(step)}>
          <Pencil size={14} strokeWidth={2} aria-hidden="true" />
          Modifier<span className={s.srOnly}> : {title}</span>
        </button>
      </dd>
    </div>
  );
}

/**
 * La phase est pilotée par le studio : l'action principale « Recevoir mon devis
 * personnalisé » vit dans la barre d'actions persistante de l'étape.
 */
export function StepSummary({ onEdit, phase, onPhase }: { onEdit: (step: number) => void; phase: SummaryPhase; onPhase: (phase: SummaryPhase) => void }) {
  const { state, reset } = useSimulator();
  const { config, media } = state;
  const router = useRouter();
  /** Autre voie que le devis : la configuration accompagne le formulaire de contact. */
  const joinContact = () => {
    const summary = { logo: media.logo !== null, hero: media.hero !== null, extras: media.extras.length };
    if (writeHandoff(sessionStore(), { configuration: config, media: summary })) router.push("/contact#formulaire");
  };
  const r = resolveContent(config);
  const direction = getDirection(config.direction);
  const advanced = config.features.filter(isAdvancedFeature);
  const standard = config.features.filter((f) => !isAdvancedFeature(f));

  const [contact, setContact] = useState<QuoteContact>(() => emptyContact(config.business.name));
  const [touched, setTouched] = useState<Partial<Record<keyof QuoteContact, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const formShown = useRef<number>(0);
  const formTitle = useRef<HTMLHeadingElement>(null);
  // Ouverture du formulaire (depuis la barre d'actions) : horodatage anti-robot et focus sur son titre.
  useEffect(() => {
    if (phase !== "form") return;
    formShown.current = Date.now();
    formTitle.current?.focus();
  }, [phase]);
  const errors = contactErrors(contact);
  const show = (f: keyof QuoteContact) => (touched[f] ? errors[f] : undefined);
  const set = (f: keyof QuoteContact, v: string) => setContact((c) => ({ ...c, [f]: v }));
  const blur = (f: keyof QuoteContact) => setTouched((t) => ({ ...t, [f]: true }));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return; // double soumission
    if (Object.keys(errors).length > 0) {
      setTouched({ name: true, email: true, phone: true, company: true, currentSite: true, budget: true, timeline: true, message: true });
      return;
    }
    setSubmitting(true);
    setFailure(null);
    const outcome = await submitQuote(contact, config, media, Date.now() - formShown.current, honeypot);
    setSubmitting(false);
    if (outcome.ok) onPhase("done");
    else setFailure(outcome.message);
  };

  if (phase === "done") {
    return (
      <div className={s.done} role="status">
        <CircleCheck size={28} strokeWidth={1.75} aria-hidden="true" />
        <p className={s.doneTitle}>Votre demande a bien été transmise.</p>
        <p>Le studio étudie votre projet et reviendra vers vous à l&apos;adresse indiquée. Vos photographies n&apos;ont pas été envoyées : vous pourrez les transmettre ensuite.</p>
        <button type="button" className={s.ghostButton} onClick={reset}>
          Démarrer une nouvelle simulation
        </button>
      </div>
    );
  }

  if (phase === "form") {
    return (
      <form className={s.quoteForm} onSubmit={send} noValidate>
        <h3 ref={formTitle} tabIndex={-1} className={s.subTitle}>
          Votre demande de devis
        </h3>
        <p className={s.note}>
          Vous transmettez au studio la configuration ci-dessous et les coordonnées saisies, uniquement pour répondre à votre demande. Les photographies utilisées pour la simulation ne sont <b>pas</b> jointes : elles pourront être transmises ultérieurement.
        </p>
        <TextField label="Prénom et nom" autoComplete="name" value={contact.name} onChange={(e) => set("name", e.target.value)} onBlur={() => blur("name")} error={show("name")} required />
        <TextField label="Adresse e-mail" type="email" autoComplete="email" value={contact.email} onChange={(e) => set("email", e.target.value)} onBlur={() => blur("email")} error={show("email")} required />
        <TextField label="Téléphone" optional type="tel" autoComplete="tel" value={contact.phone} onChange={(e) => set("phone", e.target.value)} onBlur={() => blur("phone")} error={show("phone")} />
        <TextField label="Nom de l'entreprise" optional value={contact.company} onChange={(e) => set("company", e.target.value)} onBlur={() => blur("company")} error={show("company")} />
        <TextField label="Site internet actuel" optional inputMode="url" value={contact.currentSite} onChange={(e) => set("currentSite", e.target.value)} onBlur={() => blur("currentSite")} error={show("currentSite")} />
        <SelectField label="Budget indicatif" optional value={contact.budget} onChange={(e) => set("budget", e.target.value)} error={show("budget")}>
          <option value="">Non précisé</option>
          {budgetOptions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </SelectField>
        <SelectField label="Délai souhaité" optional value={contact.timeline} onChange={(e) => set("timeline", e.target.value)} error={show("timeline")}>
          <option value="">Non précisé</option>
          {delaiOptions.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </SelectField>
        <TextAreaField label="Informations complémentaires" optional maxLength={2000} value={contact.message} onChange={(e) => set("message", e.target.value)} error={show("message")} />
        {/* Champ piège : invisible pour les visiteurs. */}
        <div className={s.trap} aria-hidden="true">
          <label>
            Ne pas remplir
            <input type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
          </label>
        </div>
        {Object.entries(errors).some(([k]) => touched[k as keyof QuoteContact]) && (
          <p className={s.error} role="alert">
            Certains champs doivent être corrigés avant l&apos;envoi.
          </p>
        )}
        {failure && (
          <p className={s.errorBox} role="alert">
            {failure}
          </p>
        )}
        <div className={s.formActions}>
          <KeyButton type="submit" disabled={submitting} aria-disabled={submitting}>
            {submitting ? "Envoi en cours…" : "Envoyer ma demande"}
          </KeyButton>
          <button type="button" className={s.ghostButton} onClick={() => onPhase("summary")} disabled={submitting}>
            Revenir au récapitulatif
          </button>
        </div>
      </form>
    );
  }

  const demo = demoPhotoFor(config.business.industry);
  const font = getFontPair(config.brand.fontPair);
  const siteType = siteTypeRegistry.find((t) => t.id === config.structure.type)?.label;
  const customTexts = !(r.examples.headline && r.examples.about && r.examples.services);

  return (
    <div className={s.summary}>
      <div className={s.projectCard}>
        <div className={s.projectHead}>
          <span className={s.projectSwatches} aria-hidden="true">
            <i style={{ background: config.brand.primary }} />
            <i style={{ background: config.brand.secondary }} />
            <i style={{ background: config.brand.accent }} />
          </span>
          <p className={s.projectTitle}>{r.name}</p>
          <p className={s.projectMeta}>
            {r.industryLabel}
            {r.city ? ` · ${r.city}` : ""}
          </p>
        </div>
        <dl className={s.tiles}>
          <Tile title="Entreprise" step={0} onEdit={onEdit}>
            <b>{r.name}</b>
            <span>{r.industryLabel}</span>
          </Tile>
          <Tile title="Direction artistique" step={1} onEdit={onEdit}>
            <b>
              {direction.number} {direction.name}
            </b>
            <span>{directionShort[direction.id]}</span>
          </Tile>
          <Tile title="Palette" step={2} onEdit={onEdit}>
            <span className={s.swatches} aria-hidden="true">
              <i style={{ background: config.brand.primary }} />
              <i style={{ background: config.brand.secondary }} />
              <i style={{ background: config.brand.accent }} />
            </span>
            <span className={s.mono}>
              {config.brand.primary} · {config.brand.secondary} · {config.brand.accent}
            </span>
          </Tile>
          <Tile title="Typographie" step={2} onEdit={onEdit}>
            <b style={{ fontFamily: font.title, fontWeight: font.titleWeight, textTransform: font.titleCase }}>{font.label}</b>
            <span>{font.hint}</span>
          </Tile>
          <Tile title="Type de site" step={4} onEdit={onEdit}>
            <b>{siteType}</b>
            <span>
              {config.structure.sections.length} section{config.structure.sections.length > 1 ? "s" : ""}
            </span>
          </Tile>
          <Tile title="Médias" step={3} onEdit={onEdit}>
            <b>{media.logo ? "Logo importé" : "Sans logo"}</b>
            <span>
              {media.hero ? "Photo principale personnelle" : demo ? "Visuel de démonstration" : "Visuel d'exemple"} · {media.extras.length} photo{media.extras.length > 1 ? "s" : ""} complémentaire{media.extras.length > 1 ? "s" : ""}
            </span>
          </Tile>
          <Tile title="Sections" step={4} onEdit={onEdit} wide>
            <span className={s.tags}>
              {config.structure.sections.map((id) => (
                <span key={id}>{labelFor(config, id)}</span>
              ))}
            </span>
          </Tile>
          <Tile title="Fonctionnalités" step={5} onEdit={onEdit} wide>
            {standard.length > 0 ? (
              <span className={s.tags}>
                {standard.map((f) => (
                  <span key={f}>{featureLabel(f)}</span>
                ))}
              </span>
            ) : (
              <span>Aucune fonctionnalité sélectionnée</span>
            )}
            {advanced.length > 0 && (
              <span className={s.advanced}>
                <b>Étude personnalisée :</b> {advanced.map(featureLabel).join(", ")}
                {config.advancedNote && <> — « {config.advancedNote} »</>}
              </span>
            )}
          </Tile>
          <Tile title="Contenus" step={3} onEdit={onEdit} wide>
            <span>{customTexts ? "Textes personnalisés (les champs vides gardent l'exemple du secteur)" : "Textes d'exemple du secteur"}</span>
          </Tile>
        </dl>
      </div>

      <p className={s.estimate}>Devis personnalisé selon votre projet.</p>
      <p className={s.note}>Votre simulation est prête : utilisez « Recevoir mon devis personnalisé », toujours visible en bas du panneau.</p>
      <div className={s.formActions}>
        <button type="button" className={s.ghostButton} onClick={() => onEdit(0)}>
          Continuer ma personnalisation
        </button>
        <button type="button" className={s.ghostButton} onClick={joinContact}>
          Joindre à un message de contact
        </button>
      </div>
      <p className={s.note} data-tone="privacy">
        <Lock size={16} strokeWidth={2} aria-hidden="true" />
        <span>Rien n&apos;est envoyé tant que vous ne remplissez pas le formulaire de devis. Vos photographies ne sont jamais transmises.</span>
      </p>
    </div>
  );
}
