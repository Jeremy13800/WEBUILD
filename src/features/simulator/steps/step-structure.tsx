"use client";

import { ArrowDown, ArrowUp, Info } from "lucide-react";
import { sectionRegistry, siteTypeRegistry } from "../config/sections";
import { useSimulator } from "../state/context";
import { CardGroup, CheckRow, Group, Note } from "../components/fields";
import { Icon } from "../components/icon";
import { sectionIcons, siteTypeIcons } from "../components/icons";
import { labelFor } from "../utils/resolve";
import type { SiteType } from "../types";
import s from "../simulator.module.css";

const TYPE_OPTIONS = siteTypeRegistry.map((t) => ({ value: t.id, label: t.label, hint: t.hint, icon: <Icon icon={siteTypeIcons[t.id]} size={22} /> }));

export function StepStructure() {
  const { state, dispatch } = useSimulator();
  const { config } = state;
  const active = config.structure.sections;
  const inactive = sectionRegistry.filter((d) => !active.includes(d.id));
  const pages = active.filter((id) => id !== "accueil");

  return (
    <>
      <CardGroup<SiteType>
        legend="Type de site"
        name="siteType"
        value={config.structure.type}
        onChange={(siteType) => dispatch({ type: "siteType", siteType })}
        options={TYPE_OPTIONS}
        layout="row"
      />

      <Group legend="Sections de votre site" aside={`${active.length} section${active.length > 1 ? "s" : ""} active${active.length > 1 ? "s" : ""}`} hint="Dans l'ordre d'affichage. Décochez une section pour la retirer, utilisez les flèches pour la déplacer.">
        <ol className={s.sectionList}>
          {active.map((id, i) => {
            const def = sectionRegistry.find((d) => d.id === id);
            if (!def) return null;
            const label = labelFor(config, id);
            return (
              <li key={id}>
                <span className={s.sectionIndex} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <CheckRow
                  checked
                  onChange={() => dispatch({ type: "toggleSection", id })}
                  label={label}
                  hint={def.hint}
                  icon={<Icon icon={sectionIcons[id]} />}
                  badge={def.locked ? "Toujours présente" : undefined}
                  disabled={def.locked}
                />
                {!def.locked && (
                  <span className={s.moveButtons}>
                    <button type="button" disabled={i <= 1} onClick={() => dispatch({ type: "moveSection", id, delta: -1 })} aria-label={`Monter la section ${label}`}>
                      <ArrowUp size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button type="button" disabled={i === active.length - 1} onClick={() => dispatch({ type: "moveSection", id, delta: 1 })} aria-label={`Descendre la section ${label}`}>
                      <ArrowDown size={17} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {inactive.length > 0 && (
          <>
            <p className={s.subLabel}>Sections disponibles</p>
            <ul className={s.sectionPool}>
              {inactive.map((def) => (
                <li key={def.id}>
                  <CheckRow checked={false} onChange={() => dispatch({ type: "toggleSection", id: def.id })} label={labelFor(config, def.id)} hint={def.hint} icon={<Icon icon={sectionIcons[def.id]} />} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Group>

      {(config.structure.type === "multipage" || config.structure.type === "refonte") && (
        <div className={s.sitemap}>
          <p className={s.subLabel}>Représentation indicative des pages</p>
          <ul aria-label="Pages indicatives du site">
            <li data-root="">Accueil</li>
            {pages.map((id) => (
              <li key={id}>{labelFor(config, id)}</li>
            ))}
          </ul>
        </div>
      )}
      <Note icon={<Info size={16} strokeWidth={2} aria-hidden="true" />}>Les pages légales nécessaires à votre futur site seront définies lors de sa réalisation.</Note>
    </>
  );
}
