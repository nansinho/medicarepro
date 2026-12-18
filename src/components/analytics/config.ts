/**
 * ID de mesure GA4 du site, seulement s'il a la bonne forme (G-XXXX).
 * Sans lui, ni traceur, ni bandeau, ni lien « Gérer les cookies » : aucun
 * cookie de mesure n'est déposé, il n'y a donc rien à consentir.
 * `NEXT_PUBLIC_` : valeur figée à la construction du site.
 */
export function measurementId(): string | undefined {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim().toUpperCase();
  return id && /^G-[A-Z0-9]+$/.test(id) ? id : undefined;
}
