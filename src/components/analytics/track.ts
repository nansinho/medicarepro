import { splitLocale } from "@/i18n/config";

/* ============================================================
   Clics qui comptent pour le site : ceux qui mènent à un client.
   La mesure améliorée de GA4 compte déjà les pages vues, le
   défilement, les liens sortants et les envois de formulaire ; ici
   on nomme ce qu'elle ne sait pas reconnaître.

   Fonction pure (testée) : elle ne lit que ce qu'on lui passe.
   ============================================================ */

export type TrackedEvent = { name: string; params: Record<string, string> };

export type LinkInfo = {
  /** Adresse absolue du lien (anchor.href, déjà résolue par le navigateur). */
  href: string;
  /** Texte visible du lien, pour distinguer « Demander une démo » de « Contact ». */
  text: string;
  /** Attribut hreflang (liens du sélecteur de langue). */
  hreflang?: string | null;
  /** Le lien désigne-t-il la page ou la langue courante ? */
  current?: boolean;
};

const clean = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 100);

export function classifyClick(link: LinkInfo, here: URL): TrackedEvent | null {
  let url: URL;
  try {
    url = new URL(link.href, here);
  } catch {
    return null;
  }
  const text = clean(link.text);

  if (url.protocol === "tel:") return { name: "contact_click", params: { method: "phone", link_text: text } };
  if (url.protocol === "mailto:") return { name: "contact_click", params: { method: "email", link_text: text } };
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  /* Sélecteur de langue : un lien hreflang vers une AUTRE langue. */
  if (link.hreflang && !link.current) {
    return {
      name: "language_switch",
      params: {
        from_language: splitLocale(here.pathname).locale,
        to_language: splitLocale(url.pathname).locale,
      },
    };
  }

  const path = url.pathname.replace(/\/+$/, "") || "/";
  const isApp = url.hostname.startsWith("app.");

  /* Inscription : dans le logiciel (app.…/register) ou, selon le réglage
     INSCRIPTION_DANS_APP, sur la vitrine (/inscription). */
  if ((isApp && /\/(register|signup|inscription)(\/|$)/.test(path)) || path === "/inscription") {
    return {
      name: "signup_click",
      params: { plan: url.searchParams.get("plan") ?? "", link_text: text },
    };
  }
  if (isApp) return { name: "login_click", params: { link_text: text } };

  if (url.host === here.host && splitLocale(path).path === "/contact" && splitLocale(here.pathname).path !== "/contact") {
    return { name: "contact_cta_click", params: { link_text: text } };
  }
  return null;
}
