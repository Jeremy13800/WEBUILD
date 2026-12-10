"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "@/config/brand";
import { mainNavigation } from "@/config/navigation";
import { Mark } from "@/components/brand/mark";
import { KeyLink } from "@/components/ui/key-cta";
import { cn } from "@/lib/utils";
import styles from "./header.module.css";

const DESKTOP = "(min-width: 960px)";

export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [section, setSection] = useState<string>();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const contactHref = isHome ? "#contact" : "/contact";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Section de l'accueil en cours de lecture, signalée dans la navigation.
  useEffect(() => {
    setSection(undefined);
    if (!isHome) return;
    const ids = mainNavigation.flatMap((item) => (item.section ? [item.section] : []));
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

  return (
    <header className={styles.header} data-scrolled={scrolled || open || undefined}>
      <div className={cn("ds-wrap", styles.bar)}>
        <Link href="/" className={styles.brand} onClick={() => close()}>
          <Mark className={styles.mark} />
          <span>{brand.name}</span>
        </Link>

        <nav className={styles.nav} aria-label="Navigation principale">
          {mainNavigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="step-link"
              aria-current={
                item.section ? (section === item.section ? "location" : undefined) : pathname === item.href ? "page" : undefined
              }
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <KeyLink href={contactHref} compact className={styles.contact}>
          Contact
        </KeyLink>

        <button
          ref={toggleRef}
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((value) => !value)}
        >
          <span>{open ? "Fermer" : "Menu"}</span>
          <span className={styles.toggleIcon} aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
      </div>

      <div id="menu-mobile" ref={menuRef} className={styles.menu} data-open={open || undefined}>
        <nav aria-label="Menu">
          {mainNavigation.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              style={{ "--i": index } as React.CSSProperties}
              onClick={() => close()}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.menuAction} style={{ "--i": mainNavigation.length } as React.CSSProperties}>
          <KeyLink href={contactHref} onClick={() => close()}>
            {brand.cta}
          </KeyLink>
        </div>
      </div>
    </header>
  );
}
