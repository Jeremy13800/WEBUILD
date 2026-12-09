"use client";

import { useId } from "react";
import { LIMITS } from "../schemas/configuration";
import { useSimulator } from "../state/context";
import { demoPhotoFor } from "../config/demo-photos";
import { exampleContent } from "../config/industries";
import { ChipGroup, Group, TextAreaField, TextField } from "../components/fields";
import { ExtrasPicker, MediaPicker, PrivacyNote } from "../components/media-picker";
import type { HeroFocus, WebsiteContent } from "../types";
import s from "../simulator.module.css";

const FOCUS: { value: HeroFocus; label: string }[] = [
  { value: "top", label: "Haut" },
  { value: "center", label: "Centre" },
  { value: "bottom", label: "Bas" },
];

/** Bloc thématique de l'étape (titre visible, sans imbriquer de fieldset inutile). */
function Block({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div className={s.block} role="group" aria-labelledby={id}>
      <h3 id={id} className={s.blockTitle}>
        {title}
      </h3>
      {intro && <p className={s.hint}>{intro}</p>}
      {children}
    </div>
  );
}

export function StepContent() {
  const { state, dispatch } = useSimulator();
  const { config, media } = state;
  const ex = exampleContent(config.business);
  const demo = demoPhotoFor(config.business.industry);
  const patch = (p: Partial<Omit<WebsiteContent, "services">>) => dispatch({ type: "content", patch: p });
  const services = config.content.services;
  const setService = (i: number, field: "title" | "text", value: string) => {
    const next = [...services];
    while (next.length <= i) next.push({ title: "", text: "" });
    next[i] = { ...next[i], [field]: value };
    dispatch({ type: "services", services: next });
  };

  return (
    <>
      <p className={s.exampleHint}>
        <span className={s.exampleTag}>Exemple</span>
        Les textes grisés sont des exemples de votre secteur : laissez un champ vide pour les conserver.
      </p>

      <Block title="Accroche principale">
        <TextField label="Titre principal" optional value={config.content.headline} maxLength={LIMITS.headline} placeholder={ex.headline} onChange={(e) => patch({ headline: e.target.value })} />
        <TextAreaField label="Sous-titre" optional value={config.content.subheadline} maxLength={LIMITS.subheadline} placeholder={ex.subheadline} onChange={(e) => patch({ subheadline: e.target.value })} />
        <TextField label="Texte du bouton d'action" optional value={config.content.ctaLabel} maxLength={LIMITS.ctaLabel} placeholder={ex.ctaLabel} onChange={(e) => patch({ ctaLabel: e.target.value })} />
      </Block>

      <Block title="Présentation de l'entreprise">
        <TextAreaField label="Texte de présentation" optional value={config.content.about} maxLength={LIMITS.about} placeholder={ex.about} onChange={(e) => patch({ about: e.target.value })} />
      </Block>

      <Block title="Vos services" intro={`Jusqu'à ${LIMITS.services} services. Les lignes vides reprennent les exemples du secteur.`}>
        <Group legend="Principaux services" className={s.srLegend}>
          {Array.from({ length: Math.min(LIMITS.services, Math.max(3, services.length + 1)) }, (_, i) => (
            <div key={i} className={s.serviceRow}>
              <span className={s.serviceIndex} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <TextField label={`Service ${i + 1}`} optional value={services[i]?.title ?? ""} maxLength={LIMITS.serviceTitle} placeholder={ex.services[i]?.title ?? "Nom du service"} onChange={(e) => setService(i, "title", e.target.value)} />
              <TextField label={`Description du service ${i + 1}`} optional value={services[i]?.text ?? ""} maxLength={LIMITS.serviceText} placeholder={ex.services[i]?.text ?? ""} onChange={(e) => setService(i, "text", e.target.value)} />
            </div>
          ))}
        </Group>
      </Block>

      <Block title="Univers photographique">
        <MediaPicker legend="Photographie principale" hint="Affichée en premier écran de votre site." asset={media.hero} kind="hero" demo={demo} />
        {(media.hero || demo) && (
          <ChipGroup<HeroFocus> legend="Cadrage de la photographie principale" name="heroFocus" value={config.heroFocus} options={FOCUS} onChange={(value) => dispatch({ type: "heroFocus", value })} />
        )}
        <ExtrasPicker extras={media.extras} />
        <PrivacyNote />
      </Block>
    </>
  );
}
