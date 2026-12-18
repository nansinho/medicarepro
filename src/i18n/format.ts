/* Mise en forme des libellés, prix et nombres (sans dictionnaire :
   importable côté client). */

import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from "./config";
import { formatPrice } from "@/components/cms/format";

/** Remplace les variables d'un libellé : fmt("ou au {phone}", { phone }). */
export function fmt(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (all, name: string) => vars[name] ?? all);
}

/** Coupe un libellé autour d'une variable, pour l'habiller (numéro de
 *  téléphone isolé en sens gauche-droite dans une phrase en arabe) :
 *  around("ou au {phone}", "phone") → ["ou au ", ""]. */
export function around(template: string, name: string): [string, string] {
  const [before, after = ""] = template.split(`{${name}}`);
  return [before, after];
}

/** Prix en euros dans les usages de la langue : « 24,84 € » en français
 *  (à l'identique de l'existant), « €24.84 » en anglais, « 24,84 € » en
 *  allemand… Les montants entiers restent sans décimales. */
export function formatMoney(value: number, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return `${formatPrice(value)}\u00a0€`;
  const decimals = Number.isInteger(value) ? 0 : 2;
  return new Intl.NumberFormat(LOCALE_INFO[locale].intl, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** Nombre dans les usages de la langue (séparateurs de milliers et décimales). */
export function formatNumber(value: number, locale: Locale, decimals?: number): string {
  return new Intl.NumberFormat(LOCALE_INFO[locale].intl, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
