import { KeyLink } from "@/components/ui/key-cta";
import { SimulatorDemo } from "@/components/home/simulator-demo";
import { directionRegistry } from "@/features/simulator/config/directions";
import { industryRegistry } from "@/features/simulator/config/industries";
import styles from "./simulator-preview.module.css";

/**
 * Présentation du simulateur sur l'accueil : le simulateur lui-même n'est pas
 * embarqué, seuls quelques-uns de ses rendus sont montrés (simulator-demo.tsx).
 */
// Chiffres lus dans les registres du simulateur : ils suivent l'outil.
const FACTS = [
  [industryRegistry.length, "secteurs d’activité"],
  [directionRegistry.length, "directions artistiques"],
  [directionRegistry.reduce((total, direction) => total + direction.palettes.length, 0), "palettes de couleurs"],
  [3, "formats de prévisualisation"], // ordinateur, tablette, mobile
] as const;

/** Argumentaire et bouton : sous le titre, ou sous l'aperçu sur téléphone (un seul des deux est affiché). */
function Pitch({ className }: { className: string }) {
  return (
    <div className={className}>
      <p className={`ds-lead ${styles.lead}`}>
        Personnalisez votre identité, explorez six univers graphiques et découvrez votre futur site internet prendre forme
        en temps réel.
      </p>
      <div className={styles.action}>
        <KeyLink href="/simulateur">Imaginer mon futur site</KeyLink>
      </div>
      <p className={styles.reassure}>Gratuit · Sans engagement · Sans inscription</p>
    </div>
  );
}

export function SimulatorPreview() {
  return (
    <section id="simulateur" className={`ds-section ds-section--graphite ${styles.section}`} aria-labelledby="simulateur-titre">
      <div className={`ds-wrap ${styles.head}`} data-reveal="up">
        <p className={styles.kicker}>Studio de création interactif</p>
        <h2 id="simulateur-titre" className={styles.title}>
          Et si vous pouviez voir votre futur site <em>avant même de le&nbsp;commander&nbsp;?</em>
        </h2>
        <Pitch className={`${styles.pitch} ${styles.pitchAbove}`} />
      </div>

      <div className="ds-wrap">
        <SimulatorDemo />
        <Pitch className={`${styles.pitch} ${styles.pitchBelow}`} />
      </div>

      {/* Le socle vert : la fenêtre d'aperçu repose dessus. */}
      <div className={`ds-section--key ${styles.floor}`}>
        <div className={`ds-wrap ${styles.foot}`}>
          <ul className={styles.facts}>
            {FACTS.map(([value, label]) => (
              <li key={label}>
                <b>{value}</b> <span>{label}</span>
              </li>
            ))}
          </ul>
          <div className={styles.closing}>
            <p className={styles.note}>
              Essayez vos textes et vos photos, puis joignez votre configuration à une demande de devis. Le site définitif,
              lui, est conçu sur mesure par le studio.
            </p>
            <div className={styles.action}>
              <KeyLink href="/simulateur">Essayer le simulateur</KeyLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
