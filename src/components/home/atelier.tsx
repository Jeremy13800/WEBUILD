"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Accessibility,
  AppWindow,
  Code,
  Gem,
  Layers,
  LayoutTemplate,
  type LucideIcon,
  Monitor,
  Palette,
  PenTool,
  RefreshCw,
  ScanSearch,
  Search,
  Server,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { expertises } from "@/data/studio/content";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./atelier.module.css";

const ICONS: Record<string, LucideIcon> = {
  "Sites vitrines": Monitor,
  "Sites premium": Gem,
  Responsive: Smartphone,
  Audit: ScanSearch,
  Modernisation: Sparkles,
  Refonte: RefreshCw,
  "Direction artistique": Palette,
  Maquettes: LayoutTemplate,
  "Expérience utilisateur": Users,
  "Applications web": AppWindow,
  "Fonctionnalités métier": Layers,
  Développement: Code,
  Performance: Zap,
  "Référencement technique": Search,
  Accessibilité: Accessibility,
  Hébergement: Server,
  Maintenance: Wrench,
  Évolution: TrendingUp,
};

const two = (n: number) => String(n).padStart(2, "0");

/**
 * « L'Atelier » : six expertises que le visiteur explore à son rythme, au survol
 * ou au clic (aucun défilement automatique). Un seul balisage pour deux compositions : accordéon
 * sur petit écran, où retoucher l'expertise ouverte la referme ; sur grand écran, la liste à gauche et les détails empilés
 * dans la même case à droite, dont la hauteur ne change donc jamais.
 */
export function Atelier() {
  const [active, setActive] = useState(0);
  /** Expertise demandée : elle s'affiche dès que son visuel est prêt. */
  const [wanted, setWanted] = useState(0);
  /** Visuels demandés au réseau. */
  const [ready, setReady] = useState<number[]>([]);
  const [near, setNear] = useState(false);
  const board = useRef<HTMLDivElement>(null);

  const prepare = (...indexes: number[]) =>
    setReady((list) => {
      const added = indexes.filter((i) => i >= 0 && i < expertises.length && !list.includes(i));
      return added.length ? [...list, ...added] : list;
    });

  // Les images ne sont demandées qu'à l'approche de la section.
  useEffect(() => {
    const node = board.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < 0)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // L'expertise affichée et la suivante sont prêtes à l'avance.
  useEffect(() => {
    if (near && wanted >= 0) prepare(wanted, wanted + 1);
  }, [near, wanted]);

  // Tout refermé sur petit écran puis écran élargi : la colonne de droite n'est jamais vide.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 960px)");
    const reopen = () => wide.matches && setWanted((value) => Math.max(value, 0));
    wide.addEventListener("change", reopen);
    return () => wide.removeEventListener("change", reopen);
  }, []);

  // Le changement attend le décodage du visuel (une seconde au plus) : jamais d'écran vide.
  useEffect(() => {
    if (wanted === active) return;
    let cancelled = false;
    const img = board.current?.querySelector<HTMLImageElement>(`[data-panel="${wanted}"] img`);
    if (!img && !ready.includes(wanted)) return;
    Promise.race([img?.decode().catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 1000))]).then(() => {
      if (!cancelled) setActive(wanted);
    });
    return () => {
      cancelled = true;
    };
  }, [wanted, active, ready]);

  function select(index: number) {
    prepare(index);
    setWanted(index);
    // Accordéon : le panneau refermé au-dessus ne doit pas emporter le titre hors de l'écran.
    if (window.matchMedia("(max-width: 959px)").matches) {
      setTimeout(() => {
        const button = document.getElementById(`expertise-${expertises[index].id}`);
        if (button && button.getBoundingClientRect().top < 80) button.scrollIntoView({ block: "start", behavior: "smooth" });
      }, 460);
    }
  }

  function onClick(index: number) {
    if (index !== wanted || !window.matchMedia("(max-width: 959px)").matches) return select(index);
    // Accordéon : toucher l'expertise ouverte la referme, sans attendre de visuel.
    setWanted(-1);
    setActive(-1);
  }

  /**
   * Grand écran : survoler une expertise suffit. On écoute le mouvement de la souris,
   * pas l'entrée sur la ligne : faire défiler la page sous un curseur immobile ne
   * change rien. L'accordéon, lui, reste au clic.
   */
  function onHover(event: React.PointerEvent, index: number) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(min-width: 960px)").matches) return;
    // Au premier survol, les six visuels sont préparés : les suivants sont immédiats.
    prepare(...expertises.map((_, i) => i));
    if (index !== wanted) setWanted(index);
  }

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = expertises.length - 1;
    const next = { ArrowDown: index === last ? 0 : index + 1, ArrowUp: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    document.getElementById(`expertise-${expertises[next].id}`)?.focus();
    select(next);
  }

  return (
    <section id="services" className={`ds-section ds-section--graphite ${styles.section}`} aria-labelledby="services-titre">
      <div ref={board} className={styles.board}>
        <header className={styles.head}>
          <p className={styles.kicker}>Nos expertises</p>
          <h2 id="services-titre" className={styles.title}>
            <span>Des expertises. </span>
            <span>
              Une seule <em>exigence.</em>
            </span>
          </h2>
          <p className={styles.intro}>
            De la première idée à la mise en ligne, chaque détail compte. Des solutions digitales pensées pour votre
            activité, conçues pour évoluer avec elle.
          </p>
        </header>

        {expertises.map((item, index) => {
          const current = index === active;
          return (
            <Fragment key={item.id}>
              <h3 className={styles.item} style={{ "--row": index + 2 } as React.CSSProperties}>
                <button
                  type="button"
                  id={`expertise-${item.id}`}
                  className={styles.trigger}
                  aria-expanded={index === wanted}
                  aria-controls={`detail-${item.id}`}
                  onClick={() => onClick(index)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  onPointerMove={(event) => onHover(event, index)}
                  onFocus={() => near && prepare(index)}
                >
                  <span className={styles.number}>{two(index + 1)}</span>
                  <span className={styles.label}>
                    <span className={styles.name}>{item.title}</span>
                    <span className={styles.teaser}>{item.teaser}</span>
                  </span>
                  <svg className={styles.arrow} viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M3 12h17M13 5l7 7-7 7" />
                  </svg>
                </button>
              </h3>

              <div
                id={`detail-${item.id}`}
                className={styles.panel}
                role="region"
                aria-labelledby={`expertise-${item.id}`}
                data-panel={index}
                data-open={current || undefined}
              >
                <div className={styles.inner}>
                  <div className={styles.visual}>
                    {ready.includes(index) && (
                      <Image src={`/images/expertises/${item.image}.webp`} alt={item.alt} fill loading="eager" quality={85} sizes="(min-width: 960px) 60vw, 100vw" />
                    )}
                  </div>
                  <div className={styles.detail}>
                    <p className={styles.detailTitle}>{item.title}</p>
                    <p className={styles.text}>{item.text}</p>
                    <ul className={styles.keywords}>
                      {item.keywords.map((keyword) => {
                        const Icon = ICONS[keyword] ?? PenTool;
                        return (
                          <li key={keyword}>
                            <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                            {keyword}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            </Fragment>
          );
        })}

        <div className={styles.action}>
          <KeyLink href="/offres">Découvrir nos offres et tarifs</KeyLink>
        </div>
      </div>
      <noscript>
        <p className="ds-wrap">
          <Link href="/offres">Toutes nos prestations sont détaillées sur la page des offres.</Link>
        </p>
      </noscript>
    </section>
  );
}
