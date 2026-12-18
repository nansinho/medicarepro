/* ============================================================
   Consentement à la mesure d'audience (règles CNIL).

   · Rien n'est déposé ni envoyé à Google AVANT un « oui » explicite :
     le traceur n'est même pas téléchargé tant que le visiteur n'a pas
     accepté (mode « basique » du Consent Mode de Google).
   · Refuser est aussi simple qu'accepter : même niveau de bouton.
   · Le choix, refus compris, est retenu 6 mois, puis redemandé.
   · Il se retire à tout moment par le lien « Gérer les cookies » du
     pied de page, qui appelle openCookieSettings().

   Le choix lui-même est rangé en localStorage : ce n'est pas un
   traceur (il ne quitte jamais le navigateur), il est donc exempté
   de consentement.
   ============================================================ */

export const CONSENT_KEY = "mp-consent";
export const CONSENT_VERSION = 1;
/** Durée de validité d'un choix : 6 mois (recommandation CNIL). */
export const CONSENT_TTL_MS = 182 * 24 * 60 * 60 * 1000;
/** Événement qui rouvre le panneau de choix. */
export const OPEN_EVENT = "mp:cookie-settings";
/** Événement émis quand le choix change (même onglet). */
export const CHANGE_EVENT = "mp:consent-change";

export type Consent = { v: number; analytics: boolean; at: number };

/** Choix en cours de validité, ou null s'il faut (re)demander. */
export function parseConsent(raw: string | null, now: number = Date.now()): Consent | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(raw) as Partial<Consent>;
    if (c.v !== CONSENT_VERSION || typeof c.analytics !== "boolean" || typeof c.at !== "number") return null;
    if (now - c.at > CONSENT_TTL_MS || c.at > now + 60_000) return null;
    return { v: c.v, analytics: c.analytics, at: c.at };
  } catch {
    return null;
  }
}

/* Repli quand le stockage est bloqué (navigation privée stricte) : le choix
   vaut alors pour la page ouverte seulement. */
let inMemory: string | null = null;

/** Choix brut tel que rangé (chaîne JSON), ou null. Stable entre deux
 *  lectures tant que rien ne change : sert d'instantané à useSyncExternalStore. */
export function readRawConsent(): string | null {
  try {
    return window.localStorage.getItem(CONSENT_KEY) ?? inMemory;
  } catch {
    return inMemory;
  }
}

export function readConsent(): Consent | null {
  return parseConsent(readRawConsent());
}

export function saveConsent(analytics: boolean): Consent {
  const c: Consent = { v: CONSENT_VERSION, analytics, at: Date.now() };
  inMemory = JSON.stringify(c);
  try {
    window.localStorage.setItem(CONSENT_KEY, inMemory);
  } catch {
    /* Choix valable pour cette page seulement (repli en mémoire). */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: c }));
  return c;
}

/** Abonnement aux changements du choix : même onglet et autres onglets. */
export function subscribeConsent(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === CONSENT_KEY || e.key === null) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Rouvre le panneau de choix (lien « Gérer les cookies »). */
export function openCookieSettings(): void {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Efface les cookies Google Analytics (_ga, _ga_XXXX) après un retrait
 * du consentement. Ils sont posés sur le domaine racine (.medicarepro.fr) :
 * on tente le domaine courant et chacun de ses parents.
 */
export function clearAnalyticsCookies(): void {
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((n) => n === "_ga" || n.startsWith("_ga_") || n === "_gid" || n === "_gat");
  const parts = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join(".")}`);
  for (const name of names) {
    for (const d of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
    }
  }
}
