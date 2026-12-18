import "server-only";
import { createSign } from "node:crypto";

/* ============================================================
   Accès aux API Google (Search Console, Analytics) par compte de
   service.

   Un compte de service est une identité Google sans humain derrière :
   on lui donne le droit de LIRE la propriété Search Console et la
   propriété Analytics, puis le serveur signe lui-même un jeton (JWT
   RS256) avec la clé privée du compte et l'échange contre un jeton
   d'accès d'une heure. Pas de bibliothèque googleapis : deux appels
   HTTP suffisent, et la clé ne quitte jamais le serveur.

   La clé est fournie en JSON encodé en base64 (une seule ligne, sans
   les retours à la ligne de la clé privée qui cassent les fichiers
   .env). GOOGLE_SERVICE_ACCOUNT_KEY_B64 est le nom actuel ;
   GSC_SERVICE_ACCOUNT_KEY_B64, l'ancien, reste accepté.
   ============================================================ */

export const GOOGLE_SCOPES = {
  searchConsole: "https://www.googleapis.com/auth/webmasters.readonly",
  analytics: "https://www.googleapis.com/auth/analytics.readonly",
} as const;

type ServiceAccount = {
  client_email: string;
  private_key: string;
  token_uri?: string;
};

/** Erreur lisible par un humain : affichée telle quelle dans le back office. */
export class GoogleApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "GoogleApiError";
  }
}

function rawKey(): string | undefined {
  const v =
    process.env.GOOGLE_SERVICE_ACCOUNT_KEY_B64?.trim() ||
    process.env.GSC_SERVICE_ACCOUNT_KEY_B64?.trim();
  return v || undefined;
}

let parsedCache: { raw: string; account: ServiceAccount | null; error?: string } | null = null;

/**
 * Compte de service décodé, ou la raison pour laquelle il est inutilisable.
 * Ne renvoie jamais la clé privée à l'appelant.
 */
export function serviceAccountStatus():
  | { ok: true; email: string }
  | { ok: false; reason: "missing" | "invalid"; detail?: string } {
  const account = readServiceAccount();
  if (account.ok) return { ok: true, email: account.account.client_email };
  return account;
}

function readServiceAccount():
  | { ok: true; account: ServiceAccount }
  | { ok: false; reason: "missing" | "invalid"; detail?: string } {
  const raw = rawKey();
  if (!raw) return { ok: false, reason: "missing" };
  if (parsedCache?.raw !== raw) {
    try {
      /* Accepte le JSON brut collé tel quel, ou sa forme base64. */
      const text = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
      const json = JSON.parse(text) as Partial<ServiceAccount>;
      if (!json.client_email || !json.private_key) {
        parsedCache = { raw, account: null, error: "client_email ou private_key absent du JSON" };
      } else {
        parsedCache = {
          raw,
          account: {
            client_email: json.client_email,
            private_key: json.private_key,
            token_uri: json.token_uri,
          },
        };
      }
    } catch {
      parsedCache = { raw, account: null, error: "le contenu n'est ni du JSON ni du base64 de JSON" };
    }
  }
  return parsedCache.account
    ? { ok: true, account: parsedCache.account }
    : { ok: false, reason: "invalid", detail: parsedCache.error };
}

function base64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

/** JWT signé RS256 prêt à être échangé (exporté pour les tests). */
export function signServiceJwt(
  account: Pick<ServiceAccount, "client_email" | "private_key">,
  scope: string,
  audience: string,
  nowSeconds: number,
): string {
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope,
      aud: audience,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = signer.sign(account.private_key).toString("base64url");
  return `${header}.${claims}.${signature}`;
}

const tokens = new Map<string, { token: string; expiresAt: number }>();

/** Jeton d'accès pour une portée, réutilisé jusqu'à une minute de sa fin. */
export async function googleAccessToken(scope: string): Promise<string> {
  const read = readServiceAccount();
  if (!read.ok) {
    throw new GoogleApiError(
      read.reason === "missing"
        ? "Aucun compte de service Google n'est configuré."
        : `Clé du compte de service illisible : ${read.detail}.`,
    );
  }
  const cached = tokens.get(scope);
  if (cached && cached.expiresAt - 60_000 > Date.now()) return cached.token;

  const audience = read.account.token_uri ?? "https://oauth2.googleapis.com/token";
  const assertion = signServiceJwt(read.account, scope, audience, Math.floor(Date.now() / 1000));
  const res = await fetch(audience, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !body.access_token) {
    throw new GoogleApiError(
      `Google a refusé le compte de service (${body.error ?? res.status}${
        body.error_description ? ` : ${body.error_description}` : ""
      }).`,
      res.status,
    );
  }
  tokens.set(scope, {
    token: body.access_token,
    expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000,
  });
  return body.access_token;
}

/**
 * Appel JSON authentifié. Les erreurs de Google sont traduites en une
 * phrase actionnable : la cause la plus fréquente (le compte de service
 * n'a pas été ajouté à la propriété) est nommée explicitement.
 */
export async function googleFetch<T>(
  url: string,
  scope: string,
  init: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<T> {
  const token = await googleAccessToken(scope);
  const res = await fetch(url, {
    method: init.method ?? "GET",
    headers: {
      authorization: `Bearer ${token}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (res.ok) return (await res.json()) as T;

  const body = (await res.json().catch(() => null)) as {
    error?: { message?: string; status?: string };
  } | null;
  const detail = body?.error?.message ?? res.statusText;
  if (res.status === 403 || res.status === 401) {
    throw new GoogleApiError(
      `Accès refusé par Google : le compte de service n'a pas (encore) le droit de lire cette propriété. ${detail}`,
      res.status,
    );
  }
  if (res.status === 404) {
    throw new GoogleApiError(`Propriété introuvable chez Google. ${detail}`, res.status);
  }
  if (res.status === 429) {
    throw new GoogleApiError(
      "Quota Google atteint pour le moment : réessayez dans quelques minutes.",
      res.status,
    );
  }
  throw new GoogleApiError(`Erreur Google ${res.status} : ${detail}`, res.status);
}

/* ------------------------------------------------------------
   Petit cache mémoire : les rapports changent au mieux toutes les
   heures côté Google, et chaque affichage de page en lance une
   dizaine. 15 minutes évitent de brûler le quota en rechargeant.
   ------------------------------------------------------------ */

const memo = new Map<string, { at: number; value: Promise<unknown> }>();
const MEMO_TTL = 15 * 60_000;

export function memoize<T>(key: string, run: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < MEMO_TTL) return hit.value as Promise<T>;
  const value = run();
  memo.set(key, { at: Date.now(), value });
  /* Une erreur ne reste pas en cache : le prochain affichage réessaie. */
  value.catch(() => memo.delete(key));
  return value;
}
