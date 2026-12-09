import Link from "next/link";
import { brand } from "@/config/brand";
import { footerNavigation } from "@/config/navigation";
import { siteConfig } from "@/data/site";
import { Mark } from "@/components/brand/mark";
import { ContactEmailLink } from "@/components/ui/contact-email-link";
import styles from "./footer.module.css";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className="ds-wrap">
        <div className={styles.columns}>
          <div className={styles.about}>
            <p className={styles.label}>Studio</p>
            <p>
              {brand.promise}
              <br />
              {siteConfig.address.city}, {siteConfig.address.region}.
            </p>
          </div>
          <nav aria-label="Plan du site">
            <p className={styles.label}>Parcourir</p>
            <ul className={styles.split}>
              {footerNavigation.explore.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={styles.link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className={styles.label}>Contact</p>
            <ContactEmailLink className={styles.link} />
          </div>
          <nav aria-label="Informations légales">
            <p className={styles.label}>Légal</p>
            <ul>
              {footerNavigation.legal.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={styles.link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className={styles.signature} data-reveal="up">
          <Mark className={styles.mark} />
          <p>{brand.name}</p>
        </div>

        <p className={styles.legal}>
          © {year} {brand.name}. Tous droits réservés.
        </p>
      </div>
    </footer>
  );
}
