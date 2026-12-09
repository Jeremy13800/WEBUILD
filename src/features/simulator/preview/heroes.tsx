import type { DirectionId } from "../types";
import { Photo, Visual } from "./art";
import { Actions, Btn, Eyebrow } from "./shared";
import type { PreviewProps } from "./shared";
import s from "./preview.module.css";

/** 01 — Signature : plein cadre sombre, titre monumental en bas à gauche. */
function Signature(p: PreviewProps) {
  const { config, media, r } = p;
  return (
    <section className={s.heroSig}>
      <div className={s.fill} aria-hidden="true">
        <Photo asset={media.hero} demo={p.demo} small={p.small} seed={1} focus={config.heroFocus} className={s.cover} />
        <span
          className={s.heroSigShade}
          data-photo={media.hero || p.demo ? "" : undefined}
          style={!media.hero && p.demo?.scrim ? ({ "--photo-scrim": p.demo.scrim } as React.CSSProperties) : undefined}
        />
      </div>
      <div className={s.heroSigBody}>
        <Eyebrow r={r} />
        <div className={s.heroSigTitle}>{r.headline}</div>
        <div className={s.heroSigFoot}>
          <p className={s.lead}>{r.subheadline}</p>
          <Actions {...p} />
        </div>
      </div>
      <ol className={s.heroSigIndex} aria-hidden="true">
        {r.services.slice(0, 3).map((x, i) => (
          <li key={i}>
            <b>0{i + 1}</b>
            {x.title}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** 02 — Minimal : une colonne étroite, de l'air, une image large en dessous. */
function Minimal(p: PreviewProps) {
  const { config, media, r } = p;
  return (
    <section className={s.heroMin} data-photo={media.hero || p.demo ? "" : undefined}>
      <div className={s.heroMinText}>
        <Eyebrow r={r} />
        <div className={s.heroMinTitle}>{r.headline}</div>
        <p className={s.lead}>{r.subheadline}</p>
        <Actions {...p} />
      </div>
      <div className={s.heroMinImage}>
        <Photo asset={media.hero} demo={p.demo} small={p.small} seed={4} focus={config.heroFocus} className={s.cover} />
      </div>
    </section>
  );
}

/** 03 — Editorial : grille asymétrique, titre qui chevauche une image verticale. */
function Editorial(p: PreviewProps) {
  const { config, media, r } = p;
  return (
    <section className={s.heroEdi} data-photo={media.hero || p.demo ? "" : undefined}>
      <p className={s.heroEdiMeta}>
        <span>N° 01</span>
        <span>{r.industryLabel}</span>
        <span>{r.city || "Édition"}</span>
      </p>
      <div className={s.heroEdiImage}>
        <Photo asset={media.hero} demo={p.demo} small={p.small} seed={2} focus={config.heroFocus} className={s.cover} />
        <span className={s.caption}>{r.name}</span>
      </div>
      <div className={s.heroEdiTitle}>{r.headline}</div>
      <div className={s.heroEdiSide}>
        <p className={s.lead}>{r.subheadline}</p>
        <Actions {...p} />
      </div>
    </section>
  );
}

/** 04 — Impact : aplat de couleur, capitales massives, image découpée. */
function Impact(p: PreviewProps) {
  const { config, media, r } = p;
  return (
    <section className={s.heroImp}>
      <div className={s.heroImpText}>
        <Eyebrow r={r} />
        <div className={s.heroImpTitle}>{r.headline}</div>
        <p className={s.lead}>{r.subheadline}</p>
        <Actions {...p} />
      </div>
      <div className={s.heroImpImage}>
        <span className={s.heroImpOffset} aria-hidden="true" />
        <Photo asset={media.hero} demo={p.demo} small={p.small} seed={3} focus={config.heroFocus} className={s.cover} />
      </div>
      <p className={s.heroImpStrip} aria-hidden="true">
        {r.services.slice(0, 4).map((x, i) => (
          <span key={i}>{x.title}</span>
        ))}
      </p>
    </section>
  );
}

/** 05 — Naturel : formes douces, image en arche, boutons arrondis. */
function Naturel(p: PreviewProps) {
  const { config, media, r } = p;
  return (
    <section className={s.heroNat}>
      <div className={s.heroNatText}>
        <Eyebrow r={r} />
        <div className={s.heroNatTitle}>{r.headline}</div>
        <p className={s.lead}>{r.subheadline}</p>
        <Actions {...p} />
      </div>
      <div className={s.heroNatArt}>
        <span className={s.heroNatBlob} aria-hidden="true" />
        <div className={s.heroNatArch}>
          <Photo asset={media.hero} demo={p.demo} small={p.small} seed={5} focus={config.heroFocus} className={s.cover} />
        </div>
      </div>
    </section>
  );
}

/** 06 — Corporate : deux colonnes, points clés et carte de contact rapide. */
function Corporate(p: PreviewProps) {
  const { config, media, r, has } = p;
  return (
    <section className={s.heroCor}>
      <div className={s.heroCorText}>
        <Eyebrow r={r} />
        <div className={s.heroCorTitle}>{r.headline}</div>
        <p className={s.lead}>{r.subheadline}</p>
        <Actions {...p} />
        <ul className={s.heroCorPoints}>
          {r.services.slice(0, 3).map((x, i) => (
            <li key={i}>{x.title}</li>
          ))}
        </ul>
      </div>
      <div className={s.heroCorArt}>
        <div className={s.heroCorImage}>
          <Photo asset={media.hero} demo={p.demo} small={p.small} seed={0} focus={config.heroFocus} className={s.cover} />
        </div>
        <div className={s.heroCorCard} aria-hidden="true">
          <b>{has("devis") ? "Demande de devis" : "Contact rapide"}</b>
          <span className={s.field}>Votre nom</span>
          <span className={s.field}>Votre e-mail</span>
          <Btn>Envoyer</Btn>
        </div>
      </div>
    </section>
  );
}

export const heroes: Record<DirectionId, (p: PreviewProps) => React.JSX.Element> = {
  signature: Signature,
  minimal: Minimal,
  editorial: Editorial,
  impact: Impact,
  naturel: Naturel,
  corporate: Corporate,
};

export { Visual };
