import "server-only";
import { cache } from "react";
import { DEFAULT_LOCALE, localizePath, type Locale } from "./config";
import { UI, type Ui } from "./ui";
import { SCREENS, type Screens } from "./screens";

/* ============================================================
   Langue de la requête en cours, côté serveur.
   Les routes /en, /es… la posent dès le début de leur layout et
   de leur page (setRequestLocale) ; les composants serveur la
   relisent sans qu'on la fasse descendre de prop en prop. Une
   requête qui ne la pose pas (toutes les pages françaises, le
   back office, les routes d'API) est en français.
   Stockage par requête : React.cache, propre à chaque rendu.
   ============================================================ */

const store = cache((): { locale: Locale } => ({ locale: DEFAULT_LOCALE }));

export function setRequestLocale(locale: Locale): void {
  store().locale = locale;
}

export function getRequestLocale(): Locale {
  return store().locale;
}

/** Libellés d'interface de la langue de la requête. */
export function getUi(locale: Locale = getRequestLocale()): Ui {
  return UI[locale];
}

/** Textes des écrans du logiciel montrés sur la vitrine. */
export function getScreens(locale: Locale = getRequestLocale()): Screens {
  return SCREENS[locale];
}

/** Lien interne dans la langue de la requête (voir localizePath). */
export function lp(href: string, locale: Locale = getRequestLocale()): string {
  return localizePath(href, locale);
}
