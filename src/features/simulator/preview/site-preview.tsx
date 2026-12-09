import { memo, useMemo } from "react";
import { demoPhotoFor } from "../config/demo-photos";
import type { FeatureId, MediaState, SectionId, SimulatorConfiguration } from "../types";
import { labelFor, resolveContent } from "../utils/resolve";
import { themeStyle } from "../utils/theme";
import { heroes } from "./heroes";
import { Btn } from "./shared";
import type { PreviewProps } from "./shared";
import { Catalogue, sectionComponents } from "./sections";
import s from "./preview.module.css";

function Header({ config, media, r, has }: PreviewProps) {
  const nav = config.structure.sections.filter((id) => id !== "accueil");
  const landing = config.structure.type === "landing";
  return (
    <header className={s.header}>
      {config.direction === "corporate" && (
        <p className={s.topbar}>
          <span>{r.industryLabel}</span>
          {r.city && <span>{r.city}</span>}
        </p>
      )}
      <div className={s.headerBar}>
        <span className={s.brand}>
          {media.logo ? (
            // Object URL local : next/image ne s'applique pas.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media.logo.url} alt="" className={s.logo} decoding="async" />
          ) : (
            <span className={s.wordmark}>{r.name}</span>
          )}
        </span>
        {!landing && (
          <nav className={s.nav} aria-hidden="true">
            {nav.slice(0, 4).map((id) => (
              <span key={id}>{labelFor(config, id).replace("Présentation de l'entreprise", "À propos").replace("Informations pratiques", "Infos")}</span>
            ))}
          </nav>
        )}
        <span className={s.headerEnd}>
          {has("multilingue") && <span className={s.lang}>FR · EN</span>}
          {has("vente") && <span className={s.cart}>Panier</span>}
          {has("appel") && <span className={s.callLink}>Appeler</span>}
          <span className={s.headerCta}>
            <Btn>{r.ctaLabel}</Btn>
          </span>
          {!landing && (
            <span className={s.burger} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
      </div>
    </header>
  );
}

function Footer({ config, media, r, has }: PreviewProps) {
  const nav = config.structure.sections.filter((id) => id !== "accueil");
  return (
    <footer className={s.footer}>
      <div className={s.footerMain}>
        <div>
          <span className={s.wordmark}>{media.logo ? r.name : r.name}</span>
          {r.tagline && <p className={s.tagline}>{r.tagline}</p>}
        </div>
        {config.structure.type !== "landing" && (
          <ul className={s.footerNav}>
            {nav.slice(0, 6).map((id) => (
              <li key={id}>{labelFor(config, id)}</li>
            ))}
          </ul>
        )}
        {has("reseaux") && (
          <ul className={s.social}>
            <li>Instagram</li>
            <li>Facebook</li>
            <li>LinkedIn</li>
          </ul>
        )}
      </div>
      <p className={s.legal}>© {r.name} · Mentions légales · Confidentialité</p>
    </footer>
  );
}

function CtaBand({ r }: PreviewProps) {
  return (
    <section className={s.ctaBand}>
      <div className={s.ctaTitle}>Prêt à démarrer ?</div>
      <Btn>{r.ctaLabel}</Btn>
    </section>
  );
}

export interface SitePreviewProps {
  config: SimulatorConfiguration;
  media: MediaState;
  /** Variante légère des visuels de démonstration (cadres étroits). */
  small?: boolean;
  /**
   * Édition « studio » (configurateur) : compositions de sections propres à chaque
   * direction et appels à l'action sectoriels. Sans elle, le rendu historique est
   * conservé à l'identique (démonstration de l'introduction).
   */
  studio?: boolean;
}

/**
 * Site prévisualisé : de vrais composants rendus à partir de la configuration.
 * Mis en page par des container queries (la largeur simulée, pas celle de la
 * fenêtre, décide du layout). Aucun lien, formulaire ni script n'y est actif.
 */
export const SitePreview = memo(function SitePreview({ config, media, small = false, studio = false }: SitePreviewProps) {
  const r = useMemo(() => resolveContent(config), [config]);
  const features = useMemo(() => new Set<FeatureId>(config.features), [config.features]);
  const has = (f: FeatureId) => features.has(f);
  const style = useMemo(() => themeStyle(config.direction, config.brand), [config.direction, config.brand]);
  const demo = useMemo(() => demoPhotoFor(config.business.industry), [config.business.industry]);
  const props: PreviewProps = { config, media, r, has, demo, small, studio };

  const Hero = heroes[config.direction];
  const sections = config.structure.sections.filter((id): id is Exclude<SectionId, "accueil"> => id !== "accueil");

  // Fonctionnalités qui ajoutent un bloc visible quand la section correspondante est absente.
  const extras: { key: string; node: React.ReactNode; before: SectionId | null }[] = [];
  const add = (key: string, id: SectionId, node: React.ReactNode) => {
    if (!config.structure.sections.includes(id)) extras.push({ key, node, before: "contact" });
  };
  if (has("galerie-photo")) add("galerie", "galerie", sectionComponents.galerie(props));
  if (has("portfolio")) add("realisations", "realisations", sectionComponents.realisations(props));
  if (has("blog")) add("actualites", "actualites", sectionComponents.actualites(props));
  if (has("catalogue") || has("vente")) extras.push({ key: "catalogue", node: <Catalogue {...props} />, before: "contact" });

  const contactAt = sections.indexOf("contact");
  const body = sections.map((id) => {
    const Section = sectionComponents[id];
    const atContact = id === "contact";
    return (
      <div key={id} data-slot={id}>
        {atContact && extras.map((e) => <div key={e.key}>{e.node}</div>)}
        <Section {...props} />
      </div>
    );
  });

  return (
    <div className={s.root} data-dir={config.direction} data-type={config.structure.type} data-ed={studio ? "studio" : undefined} style={style}>
      <Header {...props} />
      <Hero {...props} />
      {body}
      {contactAt === -1 && extras.map((e) => <div key={e.key}>{e.node}</div>)}
      {has("cta") && <CtaBand {...props} />}
      <Footer {...props} />
      {(has("whatsapp") || has("appel")) && (
        <div className={s.float} aria-hidden="true">
          {has("appel") && <span className={s.floatCall}>Appeler</span>}
          {has("whatsapp") && <span className={s.floatChat}>WhatsApp</span>}
        </div>
      )}
    </div>
  );
});
