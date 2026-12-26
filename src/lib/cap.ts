import "server-only";
import { env } from "@/lib/env";

/* ============================================================
   Cap (https://trycap.dev) : anti-robot des formulaires publics.

   Instance auto-hébergée partagée avec 123Forma et C&CO Formation
   (capcaptcha.123forma.fr). MediCare Pro y a son propre projet :
   sa clé de site et son secret, indépendants des autres.

   Le navigateur résout un petit calcul auprès de l'instance et
   reçoit un jeton à usage unique ; le serveur le fait valider ici
   avant d'envoyer quoi que ce soit. Ni cookie, ni image à trier.

   Clé de site ou secret absent = Cap désactivé : le formulaire garde
   ses protections d'origine (champ piège et limite par IP).
   ============================================================ */

const CAP_URL_DEFAUT = "https://capcaptcha.123forma.fr";
const DELAI_VERIFICATION_MS = 5_000;
const DELAI_SONDE_MS = 3_000;
const DUREE_SONDE_MS = 60_000;

type ConfigCap = {
  /** Adresse publique du widget, clé de site et barre finale comprises. */
  endpoint: string;
  secret: string;
  url: string;
};

export function configCap(): ConfigCap | null {
  const { CAP_URL, CAP_SITE_KEY, CAP_SECRET_KEY } = env();
  const url = (CAP_URL ?? CAP_URL_DEFAUT).trim().replace(/\/+$/, "");
  const siteKey = CAP_SITE_KEY?.trim();
  const secret = CAP_SECRET_KEY?.trim();
  if (!siteKey || !secret) return null;
  return { url, secret, endpoint: `${url}/${siteKey}/` };
}

let sonde: { joignable: boolean; jusqua: number } | null = null;

/**
 * Cap répond-il ? Départage deux cas quand un visiteur n'a pas de jeton :
 * Cap est en panne pour tout le monde (on laisse passer), ou seul ce
 * navigateur ne l'a pas exécuté, robot ou bloqueur (on refuse).
 * Résultat gardé une minute.
 */
export async function capJoignable(): Promise<boolean> {
  const config = configCap();
  if (!config) return false;
  if (sonde && sonde.jusqua > Date.now()) return sonde.joignable;
  let joignable = false;
  try {
    const res = await fetch(`${config.url}/`, {
      cache: "no-store",
      signal: AbortSignal.timeout(DELAI_SONDE_MS),
    });
    joignable = res.status < 500;
  } catch {
    // Injoignable : c'est précisément ce que la sonde cherche à savoir.
  }
  sonde = { joignable, jusqua: Date.now() + DUREE_SONDE_MS };
  return joignable;
}

/**
 * La demande peut-elle passer ? Consomme le jeton (usage unique).
 *
 * Une panne de Cap ne bloque jamais une demande de démo : perdre un futur
 * client coûte plus cher qu'un message indésirable, et la limite par IP
 * s'applique toujours. Un jeton absent ou refusé, lui, est bloquant.
 */
export async function captchaValide(jeton: string): Promise<boolean> {
  const config = configCap();
  if (!config) return true;
  if (!jeton) return !(await capJoignable());

  try {
    const res = await fetch(`${config.endpoint}siteverify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret: config.secret, response: jeton }),
      cache: "no-store",
      signal: AbortSignal.timeout(DELAI_VERIFICATION_MS),
    });
    if (res.status >= 500) {
      console.error(`[cap] siteverify a répondu HTTP ${res.status}, demande acceptée`);
      return true;
    }
    const data = (await res.json().catch(() => null)) as {
      success?: boolean;
      error?: string;
    } | null;
    if (res.ok && data?.success === true) return true;
    console.warn(`[cap] jeton refusé (HTTP ${res.status}) :`, data?.error ?? "sans détail");
    return false;
  } catch (err) {
    console.error("[cap] siteverify injoignable, demande acceptée :", err);
    return true;
  }
}
