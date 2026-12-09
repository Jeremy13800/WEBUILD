import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isBlockedDomain, resolveContactRecipients } from "@/lib/contact-recipient";
import { resolveSiteUrl } from "@/lib/site-url";

describe("domaine tiers bloqué", () => {
  it("bloque le domaine et ses sous-domaines", () => {
    assert.equal(isBlockedDomain("webuild.fr"), true);
    assert.equal(isBlockedDomain("www.WeBuild.fr."), true);
    assert.equal(isBlockedDomain("mon-webuild.fr"), false);
  });

  it("refuse tout envoi vers ce domaine ou sans destinataire valide", () => {
    assert.deepEqual(resolveContactRecipients(undefined), { ok: false, reason: "missing" });
    assert.deepEqual(resolveContactRecipients("pas-une-adresse"), { ok: false, reason: "invalid" });
    assert.deepEqual(resolveContactRecipients("ok@example.test, x@webuild.fr"), { ok: false, reason: "blocked_domain" });
    assert.deepEqual(resolveContactRecipients("Studio <ok@example.test>"), { ok: true, to: ["Studio <ok@example.test>"] });
  });
});

describe("URL publique", () => {
  it("n'accepte qu'une origine https hors domaine bloqué", () => {
    assert.equal(resolveSiteUrl("https://example.test/chemin"), "https://example.test");
    assert.equal(resolveSiteUrl("http://example.test"), null);
    assert.equal(resolveSiteUrl("https://webuild.fr"), null);
    assert.equal(resolveSiteUrl(""), null);
    assert.equal(resolveSiteUrl("n'importe quoi"), null);
  });
});
