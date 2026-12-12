"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "@/config/brand";
import { mainNavigation } from "@/config/navigation";
import { Mark } from "@/components/brand/mark";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./header.module.css";

/** Point de bascule vers le menu mobile (à garder identique dans header.module.css et tokens.css). */
const DESKTOP = "(min-width: 1100px)";
/** Défilement à partir duquel l'en-tête se réduit. */
const COMPACT_AFTER = 16;

type NavItem = (typeof mainNavigation)[number];

/**
 * « La Ligne » : l'en-tête. Sa hauteur dans la page est fixe (--header-h) ; seule la
 * barre visible se réduit au défilement, la page ne bouge donc jamais. L'attribut
 * <html data-header="compact"> expose la hauteur affichée aux éléments collants.
 */
export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [ready, setReady] = useState(false);
  const [section, setSection] = useState<string>();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const contactHref = isHome ? "#contact" : "/contact";

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > COMPACT_AFTER);
    onScroll();
    // Les transitions ne démarrent qu'après le premier état : pas d'animation au chargement.
    const frame = requestAnimationFrame(() => setReady(true));
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.header = compact ? "compact" : "top";
    return () => {
      delete document.documentElement.dataset.header;
    };
  }, [compact]);

  // Section de l'accueil en cours de lecture, signalée dans la navigation.
  useEffect(() => {
    setSection(undefined);
    if (!isHome) return;
    const ids = mainNavigation.flatMap((item) => ("section" in item && item.section ? [item.section] : []));
    const nodes = [...ids, "contact", "accueil", "simulateur"].flatMap((id) => document.getElementById(id) ?? []);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setSection(entry.target.id);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [isHome]);

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) toggleRef.current?.focus();
  }, []);

  useEffect(() => close(), [pathname, close]);

  // Menu ouvert : le reste de la page est neutralisé et ne défile pas.
  useEffect(() => {
    if (!open) return;
    const outside = [document.getElementById("main-content"), document.querySelector("footer")];
    outside.forEach((el) => el?.setAttribute("inert", ""));
    document.body.style.overflow = "hidden";
    menuRef.current?.querySelector("a")?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close(true);
    const media = window.matchMedia(DESKTOP);
    const onResize = () => media.matches && close();
    window.addEventListener("keydown", onKey);
    media.addEventListener("change", onResize);
    return () => {
      outside.forEach((el) => el?.removeAttribute("inert"));
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onResize);
    };
  }, [open, close]);

  /** Lien actif : la section lue sur l'accueil, ou la page (jamais dans le hero). */
  const current = (item: NavItem): "location" | "page" | undefined => {
    if ("section" in item && item.section) {
      if (isHome && section === item.section) return "location";
      return item.matches?.some((prefix) => pathname.startsWith(prefix)) ? "page" : undefined;
    }
    return pathname === item.href ? "page" : undefined;
  };

  return (
    <header className={styles.header} data-compact={compact || undefined} data-ready={ready || undefined} data-open={open || undefined}>
      <div className={styles.shell}>
        <div className={`ds-wrap ${styles.bar}`}>
          <div className={styles.identity}>
            <Link href="/" className={styles.brand} onClick={() => close()}>
              <Mark className={styles.mark} />
              <span>{brand.name}</span>
            </Link>
            {/* Tracé décoratif : statique, atténué au défilement, masqué quand la place manque. */}
            <svg className={styles.trace} viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="header-trace" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#d4f542" />
                  <stop offset="0.3" stopColor="#d4f542" stopOpacity="0.95" />
                  <stop offset="1" stopColor="#d4f542" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 0L62 74H300" fill="none" stroke="url(#header-trace)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>

          <nav className={styles.nav} aria-label="Navigation principale">
            {mainNavigation.map((item) => (
              <Link key={item.href} href={item.href} className={styles.link} aria-current={current(item)}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions}>
            <KeyLink href={contactHref} compact className={styles.contact}>
              Contact
            </KeyLink>
          </div>

          <button
            ref={toggleRef}
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
            <span className={styles.burger} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </button>
        </div>
      </div>

      <div id="menu-mobile" ref={menuRef} className={styles.menu} data-open={open || undefined}>
        <nav aria-label="Menu">
          {mainNavigation.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current(item)}
              style={{ "--i": index } as React.CSSProperties}
              onClick={() => close()}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.menuAction} style={{ "--i": mainNavigation.length } as React.CSSProperties}>
          <KeyLink href={contactHref} onClick={() => close()}>
            Contact
          </KeyLink>
        </div>
      </div>
    </header>
  );
}
