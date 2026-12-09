import type { ReactNode } from "react";
import { getIndustry } from "../config/industries";
import type { SectionId } from "../types";
import { labelFor } from "../utils/resolve";
import { Example, Photo, Placeholder, Visual } from "./art";
import { Btn } from "./shared";
import type { PreviewProps } from "./shared";
import s from "./preview.module.css";

function Block({ id, title, kicker, children, tone }: { id: string; title: string; kicker?: string; children: ReactNode; tone?: "alt" }) {
  return (
    <section className={s.section} data-section={id} data-tone={tone}>
      <header className={s.sectionHead}>
        {kicker && <p className={s.kicker}>{kicker}</p>}
        <div className={s.sectionTitle}>{title}</div>
      </header>
      {children}
    </section>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

function Presentation({ config, media, r, has, demo, studio }: PreviewProps) {
  const extra = media.extras[0] ?? null;
  // Édition studio : la photographie principale (personnelle, sinon sectorielle) prolonge le hero en plan rapproché.
  const asset = studio ? (extra ?? media.hero) : extra;
  return (
    <Block id="presentation" title={labelFor(config, "presentation")} kicker="À propos">
      <div className={s.about}>
        <div className={s.aboutArt}>
          <Photo asset={asset} demo={studio && !media.hero ? demo : null} detail={studio && !extra} seed={2} className={s.cover} studio={studio} />
          {has("videos") && <span className={s.play} aria-hidden="true" />}
        </div>
        <div className={s.aboutText}>
          <p className={s.aboutLead}>{r.about}</p>
          {r.tagline && <p className={s.tagline}>{r.tagline}</p>}
          {studio && (
            <dl className={s.facts}>
              <div>
                <dt>Activité</dt>
                <dd>{r.industryLabel}</dd>
              </div>
              <div>
                <dt>Zone</dt>
                <dd>{r.city || "À préciser"}</dd>
              </div>
            </dl>
          )}
          <Btn kind="ghost">En savoir plus</Btn>
        </div>
      </div>
    </Block>
  );
}

function Services({ config, r }: PreviewProps) {
  return (
    <Block id="services" title={labelFor(config, "services")} kicker="Ce que nous faisons" tone="alt">
      <ol className={s.services}>
        {r.services.map((x, i) => (
          <li key={i}>
            <b className={s.index}>{pad(i + 1)}</b>
            <span className={s.serviceTitle}>{x.title}</span>
            <span className={s.serviceText}>{x.text}</span>
          </li>
        ))}
      </ol>
    </Block>
  );
}

function Tiles({ id, config, media, count, kicker, caption, studio }: PreviewProps & { id: SectionId; count: number; kicker: string; caption: string }) {
  const photos = media.extras;
  const items = Array.from({ length: Math.max(count, Math.min(photos.length, 6)) }, (_, i) => photos[i] ?? null);
  return (
    <Block id={id} title={labelFor(config, id)} kicker={kicker}>
      <ul className={s.tiles} data-count={items.length}>
        {items.map((a, i) => (
          <li key={a?.id ?? i}>
            <Photo asset={a} seed={i + 1} className={s.cover} studio={studio} label={id === "realisations" ? "Votre réalisation" : "Votre photo"} />
            {!a && <Example />}
            <span className={s.tileCaption}>{a ? a.name.replace(/\.[^.]+$/, "") : `${caption} ${pad(i + 1)}`}</span>
          </li>
        ))}
      </ul>
    </Block>
  );
}

function Team({ config, studio }: PreviewProps) {
  return (
    <Block id="equipe" title={labelFor(config, "equipe")} kicker="Les visages">
      <ul className={s.team}>
        {[0, 1, 2].map((i) => (
          <li key={i}>
            <span className={s.avatar}>
              {studio ? <Placeholder label="Portrait" className={s.cover} /> : <Visual seed={i + 3} className={s.cover} />}
            </span>
            <span className={s.memberName}>Prénom Nom</span>
            <span className={s.memberRole}>Fonction</span>
            <Example />
          </li>
        ))}
      </ul>
    </Block>
  );
}

function Reviews({ config }: PreviewProps) {
  return (
    <Block id="avis" title={labelFor(config, "avis")} kicker="Ils en parlent" tone="alt">
      <ul className={s.reviews}>
        {[0, 1, 2].map((i) => (
          <li key={i}>
            <span className={s.quote} aria-hidden="true">
              “
            </span>
            <span className={s.reviewText}>Un avis réel de l&apos;un de vos clients prendra place ici.</span>
            <span className={s.reviewName}>Nom du client</span>
            <Example />
          </li>
        ))}
      </ul>
    </Block>
  );
}

function Pricing({ config }: PreviewProps) {
  return (
    <Block id="tarifs" title={labelFor(config, "tarifs")} kicker="Formules">
      <ul className={s.pricing}>
        {["Formule 1", "Formule 2", "Formule 3"].map((name, i) => (
          <li key={name} data-featured={i === 1 || undefined}>
            <span className={s.planName}>{name}</span>
            <span className={s.planPrice}>Tarif à définir</span>
            <span className={s.planLine} />
            <span className={s.planLine} />
            <span className={s.planLine} data-short="" />
            <Btn kind={i === 1 ? "primary" : "ghost"}>Choisir</Btn>
            <Example />
          </li>
        ))}
      </ul>
    </Block>
  );
}

function Faq({ config, r, has }: PreviewProps) {
  const noun = getIndustry(config.business.industry).noun;
  const qs = [`Comment se déroule un(e) ${noun} ?`, "Dans quels délais pouvez-vous intervenir ?", r.city ? `Vous intervenez à ${r.city} et aux alentours ?` : "Où intervenez-vous ?", "Comment obtenir plus d'informations ?"];
  return (
    <Block id="faq" title={labelFor(config, "faq")} kicker="Questions fréquentes" tone="alt">
      <ul className={s.faq} data-interactive={has("faq-interactive") || undefined}>
        {qs.map((q, i) => (
          <li key={q} data-open={i === 0 || undefined}>
            <span className={s.faqQ}>{q}</span>
            {(i === 0 || !has("faq-interactive")) && <span className={s.faqA}>Votre réponse apparaîtra ici.</span>}
          </li>
        ))}
      </ul>
      <Example />
    </Block>
  );
}

function News({ config, studio }: PreviewProps) {
  return (
    <Block id="actualites" title={labelFor(config, "actualites")} kicker="Journal">
      <ul className={s.news}>
        {[0, 1, 2].map((i) => (
          <li key={i}>
            <span className={s.newsArt}>
              {studio ? <Placeholder label="Image" className={s.cover} /> : <Visual seed={i + 1} className={s.cover} />}
            </span>
            <span className={s.newsDate}>Date</span>
            <span className={s.newsTitle}>Titre d&apos;un article d&apos;exemple</span>
            <Example />
          </li>
        ))}
      </ul>
    </Block>
  );
}

function MapMock({ city }: { city: string }) {
  return (
    <div className={s.map} aria-hidden="true">
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">
        <rect width="400" height="240" fill="var(--sp-surface)" />
        {[40, 90, 150, 200].map((y) => (
          <path key={y} d={`M0 ${y}C100 ${y - 24} 220 ${y + 26} 400 ${y - 6}`} stroke="var(--sp-line)" strokeWidth="10" fill="none" />
        ))}
        {[70, 160, 250, 330].map((x) => (
          <path key={x} d={`M${x} 0C${x + 24} 80 ${x - 20} 160 ${x + 10} 240`} stroke="var(--sp-line)" strokeWidth="6" fill="none" />
        ))}
        <circle cx="200" cy="112" r="11" fill="var(--sp-primary)" />
        <circle cx="200" cy="112" r="4" fill="var(--sp-on-primary)" />
      </svg>
      <span>{city || "Votre adresse"}</span>
    </div>
  );
}

function Contact({ config, r, has }: PreviewProps) {
  const booking = has("rendez-vous") || has("reservation");
  const quote = has("devis");
  return (
    <Block id="contact" title={quote ? "Demander un devis" : labelFor(config, "contact")} kicker="Contact" tone="alt">
      <div className={s.contact}>
        <div className={s.contactInfo}>
          <p className={s.lead}>{r.subheadline}</p>
          <dl>
            <div>
              <dt>Adresse</dt>
              <dd>{r.city || "À renseigner"}</dd>
            </div>
            <div>
              <dt>Téléphone</dt>
              <dd>À renseigner</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>À renseigner</dd>
            </div>
          </dl>
          {(has("appel") || has("whatsapp")) && (
            <div className={s.actions}>
              {has("appel") && <Btn>Appeler</Btn>}
              {has("whatsapp") && <Btn kind="ghost">WhatsApp</Btn>}
            </div>
          )}
        </div>
        <div className={s.contactForm}>
          {(has("formulaire") || quote || (!booking && !has("carte"))) && (
            <>
              <span className={s.field}>Nom</span>
              <span className={s.field}>E-mail</span>
              <span className={s.field} data-tall="">
                {quote ? "Décrivez votre projet" : "Votre message"}
              </span>
              <Btn>{quote ? "Envoyer ma demande" : "Envoyer"}</Btn>
            </>
          )}
          {booking && (
            <div className={s.booking}>
              <b>{has("reservation") && !has("rendez-vous") ? "Réserver" : "Prendre rendez-vous"}</b>
              <div className={s.days}>
                {["L", "M", "M", "J", "V", "S"].map((d, i) => (
                  <span key={i} data-on={i === 2 || undefined}>
                    {d}
                  </span>
                ))}
              </div>
              <Btn kind="ghost">Choisir un créneau</Btn>
            </div>
          )}
          {has("carte") && <MapMock city={r.city} />}
        </div>
      </div>
    </Block>
  );
}

function Infos({ config, r, has }: PreviewProps) {
  return (
    <Block id="infos" title={labelFor(config, "infos")} kicker="Pratique">
      <div className={s.infos}>
        <dl>
          <div>
            <dt>Adresse</dt>
            <dd>{r.city || "À renseigner"}</dd>
          </div>
          <div>
            <dt>Horaires</dt>
            <dd>À renseigner</dd>
          </div>
          <div>
            <dt>Accès</dt>
            <dd>À renseigner</dd>
          </div>
        </dl>
        {has("carte") ? <MapMock city={r.city} /> : <Example />}
      </div>
    </Block>
  );
}

function Catalogue({ has, studio }: PreviewProps) {
  const sell = has("vente");
  return (
    <Block id="catalogue" title="Catalogue" kicker={sell ? "Boutique" : "Catalogue"}>
      <ul className={s.products}>
        {[0, 1, 2, 3].map((i) => (
          <li key={i}>
            <span className={s.productArt}>
              {studio ? <Placeholder label="Produit" className={s.cover} /> : <Visual seed={i} className={s.cover} />}
            </span>
            <span className={s.productName}>Produit d&apos;exemple</span>
            {sell && <span className={s.productPrice}>Prix</span>}
            {sell && <Btn kind="ghost">Ajouter</Btn>}
            <Example />
          </li>
        ))}
      </ul>
    </Block>
  );
}

export const sectionComponents: Record<Exclude<SectionId, "accueil">, (p: PreviewProps) => React.JSX.Element> = {
  presentation: Presentation,
  services: Services,
  realisations: (p) => <Tiles {...p} id="realisations" count={4} kicker="Réalisations" caption="Réalisation" />,
  galerie: (p) => <Tiles {...p} id="galerie" count={6} kicker="Galerie" caption="Image" />,
  equipe: Team,
  avis: Reviews,
  tarifs: Pricing,
  faq: Faq,
  actualites: News,
  contact: Contact,
  infos: Infos,
};

export { Catalogue };
