"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { brand } from "@/config/brand";
import { KeyLink } from "@/components/ui/key-cta";
import type { VisibleProject } from "@/lib/showcase";
import { cn } from "@/lib/utils";
import styles from "./hero.module.css";

/** Durée pendant laquelle l'assemblage reste entrouvert lors d'un changement
 *  (il se referme ensuite : la transition complète dure environ 1 s). */
const OPEN_MS = 420;
/** Durée d'affichage d'un projet pendant le défilement automatique. */
const DWELL_MS = 6000;
/** Délai d'inactivité supplémentaire après un choix manuel, avant la reprise. */
const RESUME_AFTER_MANUAL_MS = 6000;

/** Matière affichée tant qu'aucun projet n'est publiable. */
const STUDIO_THEME = { material: "#e6e4dc", ink: "#141414", soft: "#454541" };
const STUDIO_PROFILE = { upper: 6, lower: 206, reach: 96 };

export function Hero({ projects }: { projects: VisibleProject[] }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  // Défilement automatique : rien n'est actif avant l'hydratation ni avec « mouvement réduit ».
  const [motionOk, setMotionOk] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focusing, setFocusing] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [manual, setManual] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const request = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const canRotate = motionOk && projects.length > 1;
  const running = canRotate && !userPaused && !hovering && !focusing && inView && tabVisible;

  // Conditions de lecture : mouvement autorisé, hero visible, onglet actif.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotionOk(!reduce.matches);
    const syncTab = () => setTabVisible(document.visibilityState === "visible");
    sync();
    syncTab();
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", syncTab);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(root);
    return () => {
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", syncTab);
      observer.disconnect();
    };
  }, []);

  // Le projet suivant est chargé à l'avance (les autres restent en chargement différé).
  useEffect(() => {
    if (!canRotate) return;
    const next = projects[(index + 1) % projects.length];
    rootRef.current?.querySelectorAll<HTMLImageElement>(`[data-slug="${next.slug}"] img`).forEach((img) => {
      img.loading = "eager";
    });
  }, [canRotate, index, projects]);

  // Profondeur : les écrans suivent très légèrement le pointeur (translate seul,
  // pas de rotation). Désactivée au tactile et avec « mouvement réduit ».
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!fine.matches) return;
    let frame = 0;
    const set = (x: number, y: number) => {
      root.style.setProperty("--px", x.toFixed(3));
      root.style.setProperty("--py", y.toFixed(3));
    };
    const onMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => set(x, y));
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      set(0, 0);
    };
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const project = projects[index];
  const theme = project?.theme ?? STUDIO_THEME;
  const profile = project?.profile ?? STUDIO_PROFILE;

  async function select(next: number, byVisitor = false) {
    if (byVisitor) setManual(true);
    const ticket = ++request.current;
    if (next === index) return;
    // Les images du projet demandé sont décodées avant la transition : aucun
    // écran vide. Au-delà d'une seconde, on enchaîne sans attendre.
    const images = rootRef.current?.querySelectorAll<HTMLImageElement>(`[data-slug="${projects[next].slug}"] img`) ?? [];
    await Promise.race([
      Promise.all(
        Array.from(images, (img) => {
          img.loading = "eager";
          return img.decode().catch(() => undefined);
        }),
      ),
      new Promise((resolve) => setTimeout(resolve, 1000)),
    ]);
    if (ticket !== request.current) return; // un autre projet a été demandé entre-temps
    clearTimeout(timer.current);
    setIndex(next);
    if (!byVisitor) setManual(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOpen(true);
    timer.current = setTimeout(() => setOpen(false), OPEN_MS);
  }

  const layer = (i: number) => ({
    className: styles.layer,
    "data-slug": projects[i].slug,
    "data-active": i === index || undefined,
  });

  return (
    <section
      ref={rootRef}
      id="accueil"
      className={styles.hero}
      data-open={open || undefined}
      aria-labelledby="hero-title"
      style={
        {
          "--material": theme.material,
          "--ink": theme.ink,
          "--soft": theme.soft,
          "--upper": profile.upper,
          "--lower": profile.lower,
          "--reach": profile.reach,
          "--i": index,
          "--n": Math.max(projects.length, 1),
        } as React.CSSProperties
      }
    >
      <div className={styles.head}>
        <h1 id="hero-title" className={cn("ds-title", styles.title)}>
          {brand.headline.map((line) => (
            <span key={line} className={styles.line}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
        <p className={styles.promise}>
          <strong>{brand.promise}</strong>
          <span>{brand.intro}</span>
        </p>
      </div>

      <div className={styles.lower} aria-hidden="true">
        <div className={styles.gap} />
        <div className={styles.material}>
          <div className={styles.ambient}>
            {projects.map((item, i) => (
              <div key={item.slug} {...layer(i)}>
                <Image src={item.media.ambient} alt="" fill sizes="100vw" priority={i === 0} fetchPriority={i === 0 ? "high" : undefined} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.action}>
        <KeyLink href="#contact" className={styles.cta}>
          {brand.cta}
        </KeyLink>
      </div>

      <div className={styles.visuals}>
        <span className={styles.pool} aria-hidden="true" />
        {project ? (
          <div className={styles.screens}>
            <div className={styles.depth}>
              <div className={styles.desktop}>
                {projects.map((item, i) => (
                  <div key={item.slug} {...layer(i)}>
                    <Image
                      src={item.media.desktop}
                      alt={i === index ? `${item.name}, site affiché sur ordinateur` : ""}
                      fill
                      sizes="(min-width: 960px) 56vw, 82vw"
                      priority={i === 0}
                      fetchPriority={i === 0 ? "high" : undefined}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className={cn(styles.depth, styles.depthNear, styles.phoneSlot)}>
              <div className={styles.phone}>
                {projects.map((item, i) => (
                  <div key={item.slug} {...layer(i)}>
                    <Image
                      src={item.media.mobile}
                      alt={i === index ? `${item.name}, site affiché sur téléphone` : ""}
                      fill
                      sizes="(min-width: 960px) 14vw, 26vw"
                      priority={i === 0}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          // Aucun projet publiable : les deux écrans restent des gabarits.
          <div className={styles.screens} aria-hidden="true">
            <div className={styles.depth}>
              <div className={cn(styles.desktop, styles.blank)}>
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className={cn(styles.depth, styles.depthNear, styles.phoneSlot)}>
              <div className={cn(styles.phone, styles.blank)}>
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        className={styles.project}
        data-running={running || undefined}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        onFocus={(e) => setFocusing(e.target.matches(":focus-visible"))}
        onBlur={() => setFocusing(false)}
      >
        <div className={styles.info} aria-live={canRotate && !userPaused ? "off" : "polite"}>
          <div key={project?.slug ?? "studio"} className={styles.infoInner}>
            {project ? (
              <>
                <p className={styles.name}>{project.name}</p>
                <p>
                  {project.universe} · {project.object}
                </p>
                <p className={styles.status}>
                  {project.publication.approved ? "Projet présenté avec autorisation" : "Statut et autorisation à confirmer"}
                </p>
              </>
            ) : (
              <>
                <p className={styles.name}>Votre site prend place ici.</p>
                <p>Pensé pour l&apos;ordinateur comme pour le téléphone.</p>
              </>
            )}
          </div>
        </div>

        {projects.length > 1 && (
          <div className={styles.selector} role="group" aria-label="Choisir le projet présenté">
            <span className={styles.indicator} aria-hidden="true" />
            {projects.map((item, i) => (
              <button key={item.slug} type="button" aria-pressed={i === index} onClick={() => select(i, true)}>
                <span className={styles.label}>
                  <span className={styles.nm}>{item.shortName}</span>
                  <small>{item.universe}</small>
                </span>
                {canRotate && i === index && (
                  <span
                    key={`${index}-${manual}`}
                    className={styles.progress}
                    aria-hidden="true"
                    style={
                      {
                        "--dwell": `${DWELL_MS}ms`,
                        "--wait": manual ? `${RESUME_AFTER_MANUAL_MS}ms` : "0ms",
                      } as React.CSSProperties
                    }
                    onAnimationEnd={() => select((index + 1) % projects.length)}
                  />
                )}
              </button>
            ))}
          </div>
        )}
        {canRotate && (
          <button
            type="button"
            className={styles.control}
            aria-pressed={userPaused}
            onClick={() => setUserPaused((v) => !v)}
          >
            <span className={styles.controlIcon} aria-hidden="true" />
            {userPaused ? "Reprendre le défilement des projets" : "Mettre en pause le défilement des projets"}
          </button>
        )}
      </div>
    </section>
  );
}
