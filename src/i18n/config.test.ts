import { describe, expect, it } from "vitest";
import {
  delocalizePath,
  existsInLocale,
  localizePath,
  splitLocale,
  switchLocaleHref,
} from "./config";

describe("liens des langues", () => {
  it("préfixe les pages traduites, laisse le reste", () => {
    expect(localizePath("/tarifs", "en")).toBe("/en/tarifs");
    expect(localizePath("/tarifs#faq", "de")).toBe("/de/tarifs#faq");
    expect(localizePath("/", "ar")).toBe("/ar");
    expect(localizePath("/blog", "en")).toBe("/blog");
    expect(localizePath("/logiciel-podologue/marseille", "es")).toBe("/logiciel-podologue/marseille");
    expect(localizePath("app:register", "it")).toBe("app:register");
    expect(localizePath("mailto:contact@medicarepro.fr", "en")).toBe("mailto:contact@medicarepro.fr");
    expect(localizePath("/tarifs", "fr")).toBe("/tarifs");
  });

  it("retrouve la langue et le chemin français", () => {
    expect(splitLocale("/en/tarifs")).toEqual({ locale: "en", path: "/tarifs" });
    expect(splitLocale("/ar")).toEqual({ locale: "ar", path: "/" });
    expect(splitLocale("/tarifs")).toEqual({ locale: "fr", path: "/tarifs" });
    expect(splitLocale("/fr/tarifs")).toEqual({ locale: "fr", path: "/fr/tarifs" });
    expect(delocalizePath("/en/fonctionnalites#agenda")).toBe("/fonctionnalites#agenda");
  });

  it("le sélecteur mène à la même page, ou à l'accueil de la langue", () => {
    expect(switchLocaleHref("/en/tarifs", "de")).toBe("/de/tarifs");
    expect(switchLocaleHref("/en/tarifs", "fr")).toBe("/tarifs");
    expect(switchLocaleHref("/blog/un-article", "en")).toBe("/en");
    expect(switchLocaleHref("/blog/un-article", "fr")).toBe("/blog/un-article");
  });

  it("reconnaît une page traduite sous ses deux formes", () => {
    expect(existsInLocale("/tarifs", "en")).toBe(true);
    expect(existsInLocale("/en/tarifs", "en")).toBe(true);
    expect(existsInLocale("/blog", "en")).toBe(false);
    expect(existsInLocale("/blog", "fr")).toBe(true);
  });
});
