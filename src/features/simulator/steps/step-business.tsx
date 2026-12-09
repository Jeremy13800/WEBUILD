"use client";

import { useCallback } from "react";
import { Info } from "lucide-react";
import { industryRegistry } from "../config/industries";
import { LIMITS, businessErrors } from "../schemas/configuration";
import { useSimulator } from "../state/context";
import { CardGroup, Group, Note, TextAreaField, TextField } from "../components/fields";
import { Icon } from "../components/icon";
import { industryIcons } from "../components/industry-icons";
import type { IndustryId } from "../types";
import s from "../simulator.module.css";

const SECTOR_OPTIONS = industryRegistry.map((i) => ({ value: i.id, label: i.label, icon: <Icon icon={industryIcons[i.id]} size={22} /> }));

export function StepBusiness({ showErrors }: { showErrors: boolean }) {
  const { state, dispatch } = useSimulator();
  const b = state.config.business;
  const errors = showErrors ? businessErrors(state.config) : {};
  const patch = (p: Partial<typeof b>) => dispatch({ type: "business", patch: p });
  const pickIndustry = useCallback((industry: IndustryId) => dispatch({ type: "industry", industry }), [dispatch]);

  return (
    <>
      <TextField
        label="Nom de l'entreprise"
        mandatory
        value={b.name}
        maxLength={LIMITS.name}
        autoComplete="organization"
        onChange={(e) => patch({ name: e.target.value })}
        error={errors.name}
        placeholder="Ex. Atelier Dupont"
      />

      <CardGroup<IndustryId>
        legend="Secteur d'activité"
        name="industry"
        value={b.industry}
        onChange={pickIndustry}
        options={SECTOR_OPTIONS}
        layout="tile"
      />
      {b.industry === "autre" && (
        <TextField
          label="Votre activité"
          mandatory
          value={b.customIndustry}
          maxLength={LIMITS.customIndustry}
          onChange={(e) => patch({ customIndustry: e.target.value })}
          error={errors.customIndustry}
          placeholder="Ex. Fabrication de bougies"
        />
      )}

      <Group legend="Pour aller plus loin" hint="Facultatif : sans ces informations, l'aperçu utilise des exemples adaptés à votre secteur, signalés comme tels." className={s.subtle}>
        <TextField label="Slogan" optional value={b.tagline} maxLength={LIMITS.tagline} onChange={(e) => patch({ tagline: e.target.value })} />
        <TextAreaField
          label="Description courte de l'activité"
          optional
          value={b.description}
          maxLength={LIMITS.description}
          onChange={(e) => patch({ description: e.target.value })}
          hint="Elle alimente la présentation de votre site."
        />
        <TextField
          label="Ville ou zone d'intervention"
          optional
          value={b.city}
          maxLength={LIMITS.city}
          autoComplete="address-level2"
          onChange={(e) => patch({ city: e.target.value })}
        />
      </Group>
      <Note icon={<Info size={16} strokeWidth={2} aria-hidden="true" />}>Changer de secteur adapte les sections et fonctionnalités suggérées ; vos textes et vos photographies sont conservés.</Note>
    </>
  );
}
