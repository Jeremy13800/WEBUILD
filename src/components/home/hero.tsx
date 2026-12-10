import Image from "next/image";
import Link from "next/link";
import { Box, MessagesSquare, Zap } from "lucide-react";
import { KeyLink } from "@/components/ui/key-cta";
import { HeroPointer } from "@/components/home/hero-pointer";
import styles from "./hero.module.css";

const ARGUMENTS = [
  { icon: Box, label: "100 % sur mesure" },
  { icon: Zap, label: "Rapide et responsive" },
  { icon: MessagesSquare, label: "Accompagnement personnalisé" },
];

const NOTES = [
  { id: "design", title: "Le design", text: "Identité, expérience, émotion." },
  { id: "code", title: "Le code", text: "Performance, fiabilité, évolution." },
];

/**
 * Hero « L'assemblage » : le propos à gauche, la sculpture à droite, fondue dans
 * le fond. Les repères sont tracés dans le repère de l'image (1536 × 1024) : ils
 * suivent la sculpture à toutes les tailles.
 */
export function Hero() {
  return (
    <section id="accueil" className={styles.hero} aria-labelledby="hero-title">
      <HeroPointer />
      <span className={styles.marks} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>

      <div className={styles.copy}>
        <p className={styles.kicker}>Studio de création web</p>
        <h1 id="hero-title" className={styles.title}>
          <span className={styles.line}>
            <span>Le design </span>
          </span>
          <span className={styles.line}>
            <span>rencontre </span>
          </span>
          <span className={styles.line}>
            <span>
              <em>le code.</em>
            </span>
          </span>
        </h1>
        <p className={styles.lead}>
          Du site vitrine essentiel à l&apos;expérience web immersive, nous concevons des sites internet sur mesure,
          adaptés à votre activité, à vos ambitions et à votre budget.
        </p>
        <div className={styles.actions}>
          <KeyLink href="#contact">Discuter de mon projet</KeyLink>
          <Link href="#projets" className={styles.secondary}>
            Découvrir nos réalisations
          </Link>
        </div>
      </div>

      <div className={styles.visual}>
        <div className={styles.frame}>
          <div className={styles.stage} aria-hidden="true">
            <div className={styles.sculpture}>
              <Image
                src="/images/hero/assemblage.webp"
                alt=""
                fill
                priority
                fetchPriority="high"
                quality={78}
                sizes="(min-width: 960px) 72vw, 110vw"
              />
              <span className={styles.glow} />
              <span className={styles.veil} />
            </div>
            <svg className={styles.guides} viewBox="0 0 1536 1024" fill="none">
              <path d="M500 233A404 404 0 0 1 1068 70" />
              <path d="M1262 451A404 404 0 0 1 1114 730" />
              <path className={styles.leader} pathLength="1" d="M269 173V249L391 325" />
              <path className={styles.leader} pathLength="1" d="M1095 523L1247 625V679" />
            </svg>
          </div>
          <ul className={styles.notes}>
            {NOTES.map((note) => (
              <li key={note.id} data-note={note.id}>
                <strong>{note.title}</strong>
                <span>{note.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ul className={styles.arguments}>
        {ARGUMENTS.map(({ icon: Icon, label }) => (
          <li key={label}>
            <Icon size={26} strokeWidth={1.6} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
