import { KeyButton } from "@/components/ui/key-cta";
import { DemoHero } from "../demo/demo-hero";
import s from "./intro.module.css";

interface IntroProps {
  onStart: () => void;
  saved: boolean;
  onRestore: () => void;
  onForget: () => void;
}

/** Hero de lancement : argumentaire à gauche, démonstration vivante à droite. */
export function Intro({ onStart, saved, onRestore, onForget }: IntroProps) {
  return (
    <section className={s.intro} aria-labelledby="sim-title">
      <div className={s.grid}>
        <div className={s.copy}>
          <p className={s.kicker}>Votre projet prend forme</p>
          <h1 id="sim-title" className={s.title}>
            <span className={s.l}>N&apos;imaginez plus</span> <span className={s.l}>votre futur site.</span> <span className={s.l} data-key="">
              Visualisez-le.
            </span>
          </h1>
          <p className={s.lead}>Explorez différents styles, personnalisez votre identité et découvrez votre futur site internet prendre forme sous vos yeux.</p>
          <div className={s.actions}>
            <KeyButton type="button" onClick={onStart}>
              Créer ma simulation
            </KeyButton>
          </div>
          {saved && (
            <p className={s.saved}>
              Une configuration enregistrée sur cet appareil a été trouvée.{" "}
              <button type="button" className={s.textButton} onClick={onRestore}>
                La reprendre
              </button>{" "}
              <button type="button" className={s.textButton} onClick={onForget}>
                La supprimer
              </button>
            </p>
          )}
        </div>

        <div className={s.demo}>
          <DemoHero />
        </div>

        <ul className={s.reassure}>
          <li>Gratuit et sans engagement</li>
          <li>Aucune inscription nécessaire</li>
          <li>Aperçu personnalisé en temps réel</li>
        </ul>
      </div>
    </section>
  );
}
