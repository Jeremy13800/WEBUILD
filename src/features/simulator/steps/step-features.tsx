"use client";

import { Info } from "lucide-react";
import { featureCategories, featureRegistry } from "../config/features";
import { useSimulator } from "../state/context";
import { CheckRow, Group, Note, TextAreaField } from "../components/fields";
import { Icon } from "../components/icon";
import { featureIcons } from "../components/icons";
import { LIMITS } from "../schemas/configuration";
import s from "../simulator.module.css";

export function StepFeatures() {
  const { state, dispatch } = useSimulator();
  const { features } = state.config;
  const advancedChosen = featureRegistry.some((f) => f.advanced && features.includes(f.id));
  return (
    <>
      {featureCategories.map((cat) => {
        const items = featureRegistry.filter((f) => f.category === cat.id);
        const chosen = items.filter((f) => features.includes(f.id)).length;
        return (
          <Group
            key={cat.id}
            legend={cat.label}
            aside={chosen > 0 ? `${chosen} sélectionnée${chosen > 1 ? "s" : ""}` : undefined}
            hint={cat.id === "avance" ? "Ces besoins demandent une étude personnalisée : ce n'est ni un prix, ni une garantie, ni une inclusion automatique dans une offre." : undefined}
          >
            <div className={s.optionGrid}>
              {items.map((f) => (
                <CheckRow
                  key={f.id}
                  checked={features.includes(f.id)}
                  onChange={() => dispatch({ type: "toggleFeature", id: f.id })}
                  label={f.label}
                  icon={<Icon icon={featureIcons[f.id]} />}
                  badge={f.advanced ? "Étude personnalisée" : undefined}
                />
              ))}
            </div>
          </Group>
        );
      })}
      {advancedChosen && (
        <TextAreaField
          label="Précisions sur vos besoins avancés"
          optional
          maxLength={LIMITS.advancedNote}
          value={state.config.advancedNote}
          onChange={(e) => dispatch({ type: "advancedNote", value: e.target.value })}
          hint="Décrivez ce que vous attendez : nous étudierons chaque besoin avec vous."
        />
      )}
      <Note icon={<Info size={16} strokeWidth={2} aria-hidden="true" />}>
        L&apos;aperçu représente ces fonctionnalités sans les activer : aucun paiement, aucune réservation ni collecte de données n&apos;y fonctionne.
      </Note>
    </>
  );
}
