"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { KeyButton } from "@/components/ui/key-cta";
import { pricingTiers } from "@/data/pricing";
import { contactBudgetOptions, contactDelaiOptions, offerLabel, prestationOptions } from "@/data/contact-form";
import type { ContactFormFields, ContactSimulation } from "@/lib/contact-email";
import {
  HONEYPOT_FIELD,
  contactError,
  contactFieldRules,
  normalizeWebsite,
  type ContactInvalidField,
  type ContactTextField,
} from "@/lib/contact-validation";
import { clearHandoff, hasHandoff, sessionStore } from "@/lib/simulation-session";
import { cn } from "@/lib/utils";
import styles from "./contact-form.module.css";

const STEPS = [
  { label: "Votre projet", title: "Votre projet", intro: "Commençons par comprendre ce que vous souhaitez réaliser." },
  { label: "Vos ambitions", title: "Vos ambitions", intro: "Quelques informations complémentaires pour mieux comprendre vos attentes." },
  { label: "Vos coordonnées", title: "Faisons connaissance", intro: "Laissez-nous vos coordonnées pour que nous puissions échanger sur votre projet." },
] as const;

/** Champs de chaque étape, pour valider et ramener la personne au bon endroit. */
const FIELDS_BY_STEP: (keyof ContactFormFields)[][] = [
  ["prestations", "description"],
  ["secteur", "siteActuel", "budget", "delai"],
  ["nom", "entreprise", "email", "telephone"],
];

const emptyForm: ContactFormFields = {
  prestations: [],
  description: "",
  secteur: "",
  siteActuel: "",
  budget: "",
  delai: "",
  offre: "",
  nom: "",
  entreprise: "",
  email: "",
  telephone: "",
};

/** Messages affichés selon le code d'erreur renvoyé par `/api/contact`. */
const submitErrors = {
  not_configured:
    "Le formulaire est temporairement indisponible : votre demande n'a pas été envoyée. Vos informations sont conservées, vous pourrez réessayer un peu plus tard.",
  too_fast:
    "Votre demande n'a pas été envoyée : merci de patienter quelques secondes, puis de cliquer à nouveau sur « Envoyer mon projet ».",
  rate_limited:
    "Votre demande n'a pas été envoyée : trop de tentatives depuis votre connexion. Vos informations sont conservées, réessayez dans une dizaine de minutes.",
  payload_too_large:
    "Votre demande n'a pas été envoyée : elle est trop longue. Raccourcissez votre description, puis réessayez.",
  simulation:
    "Votre demande n'a pas été envoyée : la configuration du simulateur n'a pas pu être lue. Retirez-la, puis réessayez.",
  default:
    "L'envoi a échoué : votre demande n'a pas été transmise. Vos informations sont conservées, vous pouvez réessayer.",
};

type Errors = Partial<Record<keyof ContactFormFields, string>>;
type SimulationSummary = ReturnType<typeof import("@/lib/simulation-handoff").describeSimulation>;

/**
 * Formulaire de contact en trois étapes, envoyé uniquement via `/api/contact`.
 * Le succès n'est affiché QUE sur une réponse `{ ok: true }` du serveur ; en
 * cas d'échec, la saisie est conservée et l'envoi reste possible. Les règles de
 * validation sont celles du serveur (lib/contact-validation.ts). Rien de ce qui
 * est saisi n'est conservé dans le navigateur.
 */
export function ContactForm({ tone = "light" }: { tone?: "light" | "dark" } = {}) {
  const searchParams = useSearchParams();
  const offer = pricingTiers.find((t) => t.slug === searchParams.get("offre"))?.slug ?? "";
  const uid = useId();
  const dark = tone === "dark" ? "dark" : undefined;

  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [form, setForm] = useState<ContactFormFields>({ ...emptyForm, offre: offer });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState("");
  const [attached, setAttached] = useState<{ simulation: ContactSimulation; summary: SimulationSummary } | null>(null);
  const simulation = attached?.simulation;
  // Champ piège (honeypot) : invisible et hors tabulation, seul un robot y écrit.
  const [honeypot, setHoneypot] = useState("");
  // Moment d'affichage, pour le délai minimal contrôlé côté serveur ; verrou
  // synchrone contre le double envoi.
  const startedAt = useRef(0);
  const submitting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const successTitle = useRef<HTMLParagraphElement>(null);
  const sentHeight = useRef(0);
  /** Après un changement d'étape ou une erreur : où poser le focus une fois le rendu fait. */
  const [focusTarget, setFocusTarget] = useState<{ selector: string }>();

  useEffect(() => {
    startedAt.current = Date.now();
    // Configuration envoyée depuis le simulateur : elle préremplit les champs restés vides.
    if (!hasHandoff(sessionStore())) return;
    let cancelled = false;
    // Chargé à la demande : les registres du simulateur n'alourdissent pas la page sinon.
    void import("@/lib/simulation-handoff").then(({ readHandoff, prefillFromSimulation, describeSimulation }) => {
      const handoff = readHandoff(sessionStore());
      if (cancelled || !handoff) return;
      setAttached({ simulation: handoff, summary: describeSimulation(handoff) });
      const prefill = prefillFromSimulation(handoff);
      setForm((f) => ({
        ...f,
        prestations: f.prestations.length ? f.prestations : prefill.prestations,
        description: f.description || prefill.description,
        secteur: f.secteur || prefill.secteur,
        entreprise: f.entreprise || prefill.entreprise,
      }));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!focusTarget) return;
    const node = formRef.current?.querySelector<HTMLElement>(focusTarget.selector);
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: "nearest" });
  }, [focusTarget]);
  const focus = (selector: string) => setFocusTarget({ selector });

  useEffect(() => {
    if (status !== "sent") return;
    successTitle.current?.focus({ preventScroll: true });
    // Sur mobile la section raccourcit : la confirmation ne doit pas rester hors champ.
    successTitle.current?.scrollIntoView({ block: "nearest" });
  }, [status]);

  function set<K extends keyof ContactFormFields>(field: K, value: ContactFormFields[K]) {
    setForm((f) => ({ ...f, [field]: value }));
    // Une erreur signalée disparaît dès que le champ redevient valide.
    setErrors((e) => (e[field] && !contactError(field, value) ? { ...e, [field]: undefined } : e));
  }

  function errorsFor(fields: (keyof ContactFormFields)[]) {
    const found: Errors = {};
    for (const field of fields) {
      const message = contactError(field, form[field]);
      if (message) found[field] = message;
    }
    return found;
  }

  function goTo(next: number) {
    setFailure("");
    setStep(next);
    focus(`[data-step="${next}"] h3`);
  }

  /** Affiche les erreurs, revient à l'étape du premier champ concerné et l'atteint. */
  function showErrors(found: Errors) {
    const first = FIELDS_BY_STEP.flat().find((field) => found[field]);
    if (!first) return;
    const at = FIELDS_BY_STEP.findIndex((fields) => fields.includes(first));
    setErrors(found);
    setStep(at);
    focus(`[data-step="${at}"] [name="${first}"]`);
  }

  function goNext() {
    const found = errorsFor(FIELDS_BY_STEP[step]);
    if (Object.keys(found).length) return showErrors(found);
    setErrors({});
    goTo(Math.min(step + 1, STEPS.length - 1));
  }

  function removeSimulation() {
    clearHandoff(sessionStore());
    setAttached(null);
    setFailure("");
    focus(`[data-step="${step}"] h3`);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting.current) return;
    if (step < STEPS.length - 1) return goNext();

    const found = errorsFor(FIELDS_BY_STEP.flat());
    if (Object.keys(found).length) return showErrors(found);

    submitting.current = true;
    setErrors({});
    setFailure("");
    setStatus("sending");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          siteActuel: normalizeWebsite(form.siteActuel) ?? form.siteActuel,
          ...(simulation && { simulation }),
          [HONEYPOT_FIELD]: honeypot,
          elapsedMs: Date.now() - startedAt.current,
        }),
      });
      const data: { ok?: unknown; error?: unknown; fields?: unknown } | null = await res.json().catch(() => null);
      if (res.ok && data?.ok === true) {
        // La confirmation garde la hauteur du formulaire : la section ne saute pas.
        sentHeight.current = formRef.current?.offsetHeight ?? 0;
        clearHandoff(sessionStore());
        setStatus("sent");
        return;
      }
      const code = data?.error;
      if (code === "invalid_fields" && Array.isArray(data?.fields)) {
        const fields = data.fields as ContactInvalidField[];
        const refused: Errors = {};
        for (const field of FIELDS_BY_STEP.flat()) {
          if (fields.includes(field)) refused[field] = contactError(field, form[field]) ?? "Cette valeur n'a pas été acceptée.";
        }
        if (Object.keys(refused).length) showErrors(refused);
        setFailure(fields.includes("simulation") ? submitErrors.simulation : submitErrors.default);
      } else if (code === "not_configured" || code === "too_fast" || code === "payload_too_large") {
        setFailure(submitErrors[code]);
      } else if (res.status === 429) {
        // Limite du pare-feu Vercel (règle "Contact Form Rate Limit") :
        // réponse qui ne vient pas de la route, souvent non JSON.
        setFailure(submitErrors.rate_limited);
      } else {
        setFailure(submitErrors.default);
      }
    } catch {
      setFailure(submitErrors.default);
    } finally {
      submitting.current = false;
    }
    setStatus("idle");
  }

  if (status === "sent") {
    return (
      <div className={styles.success} role="status" data-tone={dark} style={{ "--sent-height": `${sentHeight.current}px` } as React.CSSProperties}>
        <span className={styles.key} aria-hidden="true" />
        <p ref={successTitle} tabIndex={-1}>
          Votre projet commence ici.
        </p>
        <p>
          Merci pour votre confiance. Votre demande a bien été transmise. Nous reviendrons vers vous pour échanger sur
          votre projet et envisager ensemble la suite.
        </p>
      </div>
    );
  }

  // Entrée dans un champ d'une étape intermédiaire : on avance, on n'envoie pas.
  // La zone de texte et les boutons gardent leur comportement.
  function handleKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if ((e.target as HTMLElement).closest("button, a, summary, textarea")) return;
    if (e.key === "Enter" && step < STEPS.length - 1) {
      e.preventDefault();
      goNext();
    }
  }

  const summary = attached?.summary;
  const offerTier = pricingTiers.find((t) => t.slug === form.offre);

  /** Attributs communs d'un champ, liés à son libellé et à son message d'erreur. */
  const field = (name: ContactTextField) => ({
    id: `${uid}-${name}`,
    name,
    value: form[name],
    required: contactFieldRules[name].required,
    className: styles.input,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${uid}-${name}-e` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(name, e.target.value),
  });
  const shell = (name: ContactTextField, label: string) => ({
    id: `${uid}-${name}`,
    label,
    required: contactFieldRules[name].required,
    error: errors[name],
  });
  const max = (name: ContactTextField) => contactFieldRules[name].max;

  const panel = (index: number, children: React.ReactNode) => (
    <div className={styles.step} data-step={index} data-active={index === step || undefined} inert={index !== step}>
      <div className={styles.stepHead}>
        <h3 tabIndex={-1}>{STEPS[index].title}</h3>
        <p>{STEPS[index].intro}</p>
      </div>
      {children}
    </div>
  );

  return (
    <form ref={formRef} onSubmit={handleSubmit} onKeyDown={handleKeyDown} noValidate className={styles.form} data-tone={dark}>
      {/* Champ piège : hors écran (pas `display:none`, que certains robots
          savent ignorer), retiré de la tabulation et des lecteurs d'écran. */}
      <div aria-hidden style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Ne pas remplir ce champ
          <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </label>
      </div>

      {/* Progression : un repère, on n'y saute pas. */}
      <div>
        <p className={styles.progressText} aria-live="polite">
          <span>
            Étape {step + 1} / {STEPS.length}
          </span>
          <span>
            0{step + 1} — {STEPS[step].label}
          </span>
        </p>
        <ol className={styles.progress} aria-label="Étapes du formulaire">
          {STEPS.map((item, i) => (
            <li key={item.label} data-done={i <= step || undefined} aria-current={i === step ? "step" : undefined}>
              <i aria-hidden="true" />
              <span>
                0{i + 1} — {item.label}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* Ce qui accompagne la demande : configuration du simulateur, offre consultée. */}
      {summary && (
        <section className={styles.attached} aria-label="Configuration du simulateur jointe à votre demande">
          <div className={styles.attachedHead}>
            <p>
              <b>Configuration du simulateur jointe</b>
              <span>
                {summary.title ? `${summary.title} · ` : ""}direction {summary.direction}
              </span>
            </p>
            <span className={styles.swatches} aria-hidden="true">
              {summary.colors.map((color, i) => (
                <i key={i} style={{ background: color }} />
              ))}
            </span>
            <button type="button" onClick={removeSimulation}>
              Retirer<span className="sr-only"> la configuration</span>
            </button>
          </div>
          <details>
            <summary>Voir le détail</summary>
            <dl>
              {summary.details.map(([term, value]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </details>
        </section>
      )}
      {offerTier && (
        <div className={cn(styles.attached, styles.attachedHead)}>
          <p>
            <b>Offre consultée</b>
            <span>{offerLabel(offerTier)}</span>
          </p>
          <button type="button" onClick={() => set("offre", "")}>
            Retirer<span className="sr-only"> l&apos;offre</span>
          </button>
        </div>
      )}

      {/* Grand écran : étapes superposées, hauteur stable. En dessous, hauteur propre à chacune. */}
      <div className={styles.stack}>
        {panel(
          0,
          <>
            <fieldset className={styles.chips} aria-describedby={errors.prestations ? `${uid}-prestations-e` : undefined}>
              <legend>
                Type de prestation<span aria-hidden="true"> *</span>
                <span className="sr-only"> (obligatoire, plusieurs choix possibles)</span>
              </legend>
              <div>
                {prestationOptions.map((option) => (
                  <label key={option}>
                    <input
                      type="checkbox"
                      name="prestations"
                      value={option}
                      checked={form.prestations.includes(option)}
                      aria-invalid={errors.prestations ? true : undefined}
                      onChange={(e) =>
                        set("prestations", e.target.checked ? [...form.prestations, option] : form.prestations.filter((p) => p !== option))
                      }
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
              <FieldError id={`${uid}-prestations-e`} message={errors.prestations} />
            </fieldset>
            <Field {...shell("description", "Parlez-nous de votre projet")}>
              <textarea
                rows={3}
                maxLength={max("description")}
                {...field("description")}
                placeholder="Présentez votre activité, vos besoins, vos idées ou les objectifs que vous souhaitez atteindre…"
              />
            </Field>
          </>,
        )}

        {panel(
          1,
          <div className={styles.two}>
            <Field {...shell("secteur", "Secteur d'activité")}>
              <input type="text" maxLength={max("secteur")} {...field("secteur")} placeholder="Ex. : commerce, services…" />
            </Field>
            <Field {...shell("siteActuel", "Votre site internet actuel")}>
              <input
                type="text"
                inputMode="url"
                autoComplete="url"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={max("siteActuel")}
                {...field("siteActuel")}
                placeholder="https://votre-site.fr"
              />
            </Field>
            <Field {...shell("budget", "Budget envisagé")} className={styles.wide}>
              <select {...field("budget")}>
                <option value="">Sélectionnez une fourchette</option>
                {contactBudgetOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
            <Field {...shell("delai", "Délai souhaité")} className={styles.wide}>
              <select {...field("delai")}>
                <option value="">Sélectionnez un délai</option>
                {contactDelaiOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
            <p className={styles.hint}>Tout est facultatif ici. Le budget est un ordre de grandeur, pas un tarif.</p>
          </div>,
        )}

        {panel(
          2,
          <div className={styles.two}>
            <Field {...shell("nom", "Nom complet")}>
              <input type="text" autoComplete="name" maxLength={max("nom")} {...field("nom")} placeholder="Jean Dupont" />
            </Field>
            <Field {...shell("entreprise", "Entreprise")}>
              <input type="text" autoComplete="organization" maxLength={max("entreprise")} {...field("entreprise")} placeholder="Nom de votre entreprise" />
            </Field>
            <Field {...shell("email", "Adresse e-mail")}>
              <input type="email" autoComplete="email" maxLength={max("email")} {...field("email")} placeholder="vous@exemple.fr" />
            </Field>
            <Field {...shell("telephone", "Téléphone")}>
              <input type="tel" autoComplete="tel" maxLength={max("telephone")} {...field("telephone")} placeholder="06 12 34 56 78" />
            </Field>
          </div>,
        )}
      </div>

      {failure && (
        <p role="alert" className={styles.error}>
          {failure}
        </p>
      )}
      {Object.values(errors).some(Boolean) && (
        <p role="alert" className="sr-only">
          Certains champs sont à compléter ou à corriger.
        </p>
      )}

      <div className={styles.actions}>
        {/* Présent dès la première étape, mais invisible : la rangée garde la même taille partout. */}
        <button
          type="button"
          onClick={() => goTo(step - 1)}
          className={styles.back}
          data-hidden={step === 0 || undefined}
          disabled={status === "sending"}
        >
          <ArrowLeft className="size-4" strokeWidth={2.5} aria-hidden="true" />
          Précédent
        </button>

        {step < STEPS.length - 1 ? (
          <KeyButton key="continue-btn" type="button" onClick={goNext} ink={tone !== "dark"}>
            Continuer
          </KeyButton>
        ) : (
          <KeyButton key="submit-btn" type="submit" disabled={status === "sending"} ink={tone !== "dark"}>
            {status === "sending" ? "Envoi en cours…" : "Envoyer mon projet"}
          </KeyButton>
        )}
      </div>

      {/* Visible à chaque étape. Les données passent par des prestataires
          techniques (e-mail, hébergement) et ne servent qu'à répondre. */}
      <p className={styles.privacy}>
        <Lock className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>
          Vos informations servent uniquement à répondre à votre demande —{" "}
          <Link href="/politique-de-confidentialite">politique de confidentialité</Link>.
        </span>
      </p>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className={styles.fieldError}>
      {message}
    </p>
  ) : null;
}

function Field({ id, label, required, error, className, children }: { id: string; label: string; required?: boolean; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn(styles.field, className)}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <span className={styles.control}>{children}</span>
      <FieldError id={`${id}-e`} message={error} />
    </div>
  );
}
