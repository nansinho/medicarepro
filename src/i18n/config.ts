/* ============================================================
   Langues de la vitrine.
   Le français reste à la racine (adresses inchangées, référencement
   intact) ; chaque autre langue vit sous son préfixe : /en, /es,
   /it, /de, /ar. Seules les pages de TRANSLATED_PATHS existent en
   traduction : le blog et les pages villes, écrits pour la France,
   restent en français.
   Module sans dépendance serveur : importable côté client.
   ============================================================ */

export const LOCALES = ["fr", "en", "es", "it", "de", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export type ForeignLocale = Exclude<Locale, "fr">;

/* Type littéral : `locale !== DEFAULT_LOCALE` restreint `locale` aux autres langues. */
export const DEFAULT_LOCALE = "fr" satisfies Locale;
export const FOREIGN_LOCALES = LOCALES.filter((l): l is ForeignLocale => l !== "fr");

type LocaleInfo = {
  /** Nom de la langue, écrit dans la langue elle-même (sélecteur). */
  name: string;
  /** Code court affiché dans le bouton du sélecteur. */
  short: string;
  /** Valeur hreflang et attribut lang. */
  hreflang: string;
  /** Locale des formats de nombres et de dates (chiffres latins en arabe :
   *  les prix écrits dans les textes traduits restent cohérents). */
  intl: string;
  /** Locale Open Graph. */
  og: string;
  dir: "ltr" | "rtl";
};

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  fr: { name: "Français", short: "FR", hreflang: "fr-FR", intl: "fr-FR", og: "fr_FR", dir: "ltr" },
  en: { name: "English", short: "EN", hreflang: "en", intl: "en-GB", og: "en_GB", dir: "ltr" },
  es: { name: "Español", short: "ES", hreflang: "es", intl: "es-ES", og: "es_ES", dir: "ltr" },
  it: { name: "Italiano", short: "IT", hreflang: "it", intl: "it-IT", og: "it_IT", dir: "ltr" },
  de: { name: "Deutsch", short: "DE", hreflang: "de", intl: "de-DE", og: "de_DE", dir: "ltr" },
  ar: { name: "العربية", short: "AR", hreflang: "ar", intl: "ar-SA-u-nu-latn", og: "ar_SA", dir: "rtl" },
};

/** Pages traduites, sous leur adresse française. */
export const TRANSLATED_PATHS = [
  "/",
  "/fonctionnalites",
  "/bilans",
  "/avantages",
  "/tarifs",
  "/securite",
  "/a-propos",
  "/contact",
  "/mentions-legales",
  "/confidentialite",
  "/cgu",
  "/cgv",
  "/dpa",
  "/cookies",
] as const;
export type TranslatedPath = (typeof TRANSLATED_PATHS)[number];

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function isTranslatedPath(path: string): path is TranslatedPath {
  return (TRANSLATED_PATHS as readonly string[]).includes(path);
}

/** Sépare le chemin de sa requête et de son ancre : "/tarifs#faq" → ["/tarifs", "#faq"]. */
function splitHref(href: string): [string, string] {
  const i = href.search(/[?#]/);
  return i === -1 ? [href, ""] : [href.slice(0, i) || "/", href.slice(i)];
}

/**
 * Adresse d'un lien interne dans une langue. Un lien vers une page
 * traduite prend le préfixe de la langue ; un lien vers une page restée
 * en français (blog, villes…), externe ou spécial (app:, mailto:, #…) ne
 * change pas.
 */
export function localizePath(href: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !href.startsWith("/") || href.startsWith("//")) return href;
  const [path, rest] = splitHref(href);
  if (!isTranslatedPath(path)) return href;
  return path === "/" ? `/${locale}${rest}` : `/${locale}${path}${rest}`;
}

/** Adresse française d'un lien localisé : "/en/tarifs#faq" → "/tarifs#faq". */
export function delocalizePath(href: string): string {
  if (!href.startsWith("/")) return href;
  const [path, rest] = splitHref(href);
  const { locale, path: base } = splitLocale(path);
  return locale === DEFAULT_LOCALE ? href : `${base}${rest}`;
}

/** Langue et chemin français d'une adresse : "/en/tarifs" → { en, "/tarifs" }. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const [, first, ...rest] = pathname.split("/");
  if (first && first !== DEFAULT_LOCALE && isLocale(first)) {
    return { locale: first, path: `/${rest.join("/")}` };
  }
  return { locale: DEFAULT_LOCALE, path: pathname || "/" };
}

/** Lien du sélecteur de langue : la même page dans l'autre langue quand
 *  elle est traduite, sinon l'accueil de cette langue. */
export function switchLocaleHref(pathname: string, target: Locale): string {
  const { path } = splitLocale(pathname);
  if (isTranslatedPath(path)) return localizePath(path, target);
  return target === DEFAULT_LOCALE ? path : `/${target}`;
}

/** Ce lien interne mène-t-il à une page qui existe dans cette langue ? */
export function existsInLocale(href: string, locale: Locale): boolean {
  if (locale === DEFAULT_LOCALE || !href.startsWith("/")) return true;
  /* Accepte le lien français ("/tarifs") comme le lien déjà localisé ("/en/tarifs"). */
  return isTranslatedPath(splitLocale(splitHref(href)[0]).path);
}
