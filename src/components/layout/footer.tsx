import Link from "next/link";
import { brand } from "@/config/brand";
import { footerNavigation } from "@/config/navigation";
import { siteConfig } from "@/data/site";
import { Mark } from "@/components/brand/mark";
import styles from "./footer.module.css";

type FooterLink = { label: string; href: string; arrow?: boolean };
type FooterGroup = { title: string; links: readonly FooterLink[] };

const groups: readonly FooterGroup[] = [...footerNavigation.groups, footerNavigation.legal];

/** Réseaux affichés : uniquement ceux dont le lien est réellement configuré (https). */
const SOCIALS = [
  {
    label: "LinkedIn",
    href: siteConfig.social.linkedin,
    path: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.84v1.54h.06c.53-1 1.84-2.04 3.78-2.04 4.04 0 4.82 2.66 4.82 6.1V21h-4v-4.9c0-1.17-.02-2.67-1.63-2.67-1.63 0-1.88 1.27-1.88 2.59V21h-4V9.75Z",
  },
  {
    label: "Instagram",
    href: siteConfig.social.instagram,
    path: "M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5A3.95 3.95 0 0 0 16.25 3.8h-8.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Zm5.2-2.35a1.17 1.17 0 1 1 0 2.34 1.17 1.17 0 0 1 0-2.34Z",
  },
].filter((network) => network.href.startsWith("https://"));

/**
 * « La Signature » : le pied de page comme la signature d'un architecte. Le tracé
 * lumineux en bas à gauche est un SVG décoratif, statique.
 */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <svg className={styles.deco} viewBox="0 0 870 300" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="footer-trace" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#d4f542" />
            <stop offset="0.55" stopColor="#d4f542" stopOpacity="0.9" />
            <stop offset="1" stopColor="#d4f542" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="footer-slab" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#f5f4f0" stopOpacity="0.075" />
            <stop offset="1" stopColor="#f5f4f0" stopOpacity="0.015" />
          </linearGradient>
        </defs>
        <path className={styles.slab} d="M0 16L287 159V204L870 300H0Z" fill="url(#footer-slab)" />
        <path className={styles.trace} d="M0 16L287 159V204L870 300" fill="none" stroke="url(#footer-trace)" strokeWidth="2.5" strokeLinejoin="miter" vectorEffect="non-scaling-stroke" />
      </svg>

      <div className={styles.frame}>
      <div className={styles.stage}>
        <div className={styles.top}>
          <div className={styles.identity}>
            <Link href="/" className={styles.brand} aria-label={`${brand.name}, accueil`}>
              <Mark className={styles.mark} />
              <span className={styles.name}>{brand.name}</span>
            </Link>
            <span className={styles.rule} aria-hidden="true" />
            <p className={styles.tagline}>
              <span>Pensé avec exigence.</span>
              <span>
                Construit avec <em>précision.</em>
              </span>
            </p>
          </div>

          <div className={styles.nav}>
            {groups.map((group, index) => {
              const id = `footer-groupe-${index}`;
              return (
                <nav key={group.title} aria-labelledby={id} className={styles.group}>
                  <p id={id} className={styles.label}>
                    {group.title}
                  </p>
                  <ul>
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className={styles.link}>
                          {link.arrow ? (
                            <span>
                              {link.label.slice(0, link.label.lastIndexOf(" ") + 1)}
                              {/* Le dernier mot et la flèche ne se séparent jamais. */}
                              <span className={styles.last}>
                                {link.label.slice(link.label.lastIndexOf(" ") + 1)}
                                <svg className={styles.arrow} viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" focusable="false">
                                  <path d="M3 12h17M14 6l6 6-6 6" />
                                </svg>
                              </span>
                            </span>
                          ) : (
                            link.label
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              );
            })}
          </div>
        </div>

        <div className={styles.bottom}>
          <p className={styles.copyright}>
            © {year} {brand.name}. Tous droits réservés.
          </p>
          {SOCIALS.length > 0 && (
            <ul className={styles.socials} aria-label="Réseaux sociaux">
              {SOCIALS.map((network) => (
                <li key={network.label}>
                  <a href={network.href} target="_blank" rel="noopener noreferrer" className={styles.social}>
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false">
                      <path d={network.path} />
                    </svg>
                    <span className="sr-only">
                      {network.label} (nouvel onglet)
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      </div>
    </footer>
  );
}
