import { pricingTiers, maintenancePlan } from "@/data/pricing";
import { KeyLink } from "@/components/ui/key-cta";
import styles from "./pricing.module.css";

/**
 * Les trois offres, présentées comme trois pièces d'un même assemblage : la
 * recommandée est en retrait, plus haute d'une marche. Montants, contenus et
 * conditions viennent de data/pricing.ts, sans modification.
 */
export function Pricing() {
  return (
    <div className={styles.wrap}>
      <ol className={styles.tiers}>
        {pricingTiers.map((tier, i) => (
          <li
            key={tier.slug}
            className={styles.tier}
            data-featured={tier.recommended || undefined}
            data-reveal="up"
            style={{ "--delay": `${i * 90}ms` } as React.CSSProperties}
          >
            <div className={styles.top}>
              <h2 className={styles.name}>{tier.name}</h2>
              {tier.recommended && <span className={styles.badge}>Offre recommandée</span>}
            </div>
            <p className={styles.desc}>{tier.description}</p>
            <p className={styles.price}>
              <small>à partir de</small>
              <span>{tier.fromPrice} €</span>
              <small>TTC</small>
            </p>
            <ul className={styles.features}>
              {tier.features.map((f) => (
                <li key={f.label} data-included={f.included || undefined}>
                  <span className="sr-only">{f.included ? "Inclus : " : "Non inclus : "}</span>
                  {f.label}
                </li>
              ))}
            </ul>
            <KeyLink href={`/contact?offre=${tier.slug}`} compact ink={tier.recommended ? false : true}>
              Démarrer mon projet
            </KeyLink>
          </li>
        ))}
      </ol>

      <div className={styles.care} data-reveal="up">
        <div>
          <h2 className={styles.careName}>{maintenancePlan.name}</h2>
          <p>{maintenancePlan.description}</p>
        </div>
        <ul>
          {maintenancePlan.features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <p className={styles.carePrice}>
          à partir de <strong>{maintenancePlan.fromPrice} €</strong> / {maintenancePlan.period}
        </p>
      </div>
    </div>
  );
}
