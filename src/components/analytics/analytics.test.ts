import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/config";
import { CONSENT_TTL_MS, CONSENT_VERSION, parseConsent } from "./consent";
import { CONSENT_MESSAGES } from "./messages";
import { classifyClick } from "./track";

const here = new URL("https://medicarepro.fr/tarifs");
const click = (href: string, extra: Partial<Parameters<typeof classifyClick>[0]> = {}, at: URL = here) =>
  classifyClick({ href, text: "  Je  m'abonne ", ...extra }, at);

describe("clics suivis", () => {
  it("reconnaît l'inscription, dans l'app comme sur la vitrine", () => {
    expect(click("https://app.medicarepro.fr/register?plan=annual")).toEqual({
      name: "signup_click",
      params: { plan: "annual", link_text: "Je m'abonne" },
    });
    expect(click("https://medicarepro.fr/inscription")?.name).toBe("signup_click");
  });

  it("distingue la connexion au logiciel", () => {
    expect(click("https://app.medicarepro.fr/login")?.name).toBe("login_click");
  });

  it("compte les liens vers le contact, dans toutes les langues, sauf depuis le contact", () => {
    expect(click("https://medicarepro.fr/contact")?.name).toBe("contact_cta_click");
    expect(click("https://medicarepro.fr/de/contact", {}, new URL("https://medicarepro.fr/de"))?.name).toBe(
      "contact_cta_click",
    );
    expect(click("https://medicarepro.fr/contact#form", {}, new URL("https://medicarepro.fr/contact"))).toBeNull();
  });

  it("compte téléphone et e-mail", () => {
    expect(click("tel:+33600000000")?.params.method).toBe("phone");
    expect(click("mailto:contact@medicarepro.fr")?.params.method).toBe("email");
  });

  it("compte un changement de langue, pas la langue courante", () => {
    expect(click("https://medicarepro.fr/en/tarifs", { hreflang: "en" })).toEqual({
      name: "language_switch",
      params: { from_language: "fr", to_language: "en" },
    });
    expect(click("https://medicarepro.fr/tarifs", { hreflang: "fr-FR", current: true })).toBeNull();
  });

  it("ignore le reste", () => {
    expect(click("https://medicarepro.fr/fonctionnalites")).toBeNull();
    expect(click("https://www.linkedin.com/company/x")).toBeNull();
    expect(click("javascript:void(0)")).toBeNull();
  });
});

describe("consentement", () => {
  const now = Date.UTC(2026, 11, 18);
  const raw = (o: object) => JSON.stringify(o);

  it("retient un choix valide, refus compris", () => {
    expect(parseConsent(raw({ v: CONSENT_VERSION, analytics: false, at: now - 1000 }), now)).toEqual({
      v: CONSENT_VERSION,
      analytics: false,
      at: now - 1000,
    });
  });

  it("redemande après 6 mois, ou si le format change", () => {
    expect(parseConsent(raw({ v: CONSENT_VERSION, analytics: true, at: now - CONSENT_TTL_MS - 1 }), now)).toBeNull();
    expect(parseConsent(raw({ v: 0, analytics: true, at: now }), now)).toBeNull();
    expect(parseConsent("pas du json", now)).toBeNull();
    expect(parseConsent(null, now)).toBeNull();
  });
});

describe("textes du bandeau", () => {
  it("existent dans les six langues, sans trou", () => {
    const keys = Object.keys(CONSENT_MESSAGES.fr).sort();
    for (const l of LOCALES) {
      expect(Object.keys(CONSENT_MESSAGES[l]).sort()).toEqual(keys);
      for (const v of Object.values(CONSENT_MESSAGES[l])) expect(v.trim().length).toBeGreaterThan(0);
    }
  });

  it("n'emploient pas de tiret cadratin", () => {
    for (const l of LOCALES) for (const v of Object.values(CONSENT_MESSAGES[l])) expect(v).not.toContain("—");
  });
});
