import "server-only";
import { GOOGLE_SCOPES, googleFetch, memoize } from "./auth";
import type { DateRange, Period } from "./period";

/* ============================================================
   Google Search Console : ce que les gens tapent dans Google avant
   d'arriver sur medicarepro.fr, et où le site se classe.

   Propriété : GSC_SITE_URL, au format de l'API. Une propriété de
   DOMAINE s'écrit « sc-domain:medicarepro.fr » (c'est le cas ici :
   elle couvre https, http, www et les sous-domaines) ; une propriété
   de préfixe s'écrirait « https://medicarepro.fr/ ».

   dataState "all" : inclut les deux ou trois derniers jours, que
   Google publie avant de les consolider. Sans lui, la fin de chaque
   période serait vide et ferait croire à une chute.
   ============================================================ */

const API = "https://searchconsole.googleapis.com/webmasters/v3";

export function gscSiteUrl(): string | undefined {
  return process.env.GSC_SITE_URL?.trim() || undefined;
}

export type GscRow = {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

export type GscTotals = Omit<GscRow, "keys">;

type QueryBody = {
  startDate: string;
  endDate: string;
  dimensions?: ("query" | "page" | "country" | "device" | "date")[];
  rowLimit?: number;
  dataState?: "all" | "final";
  dimensionFilterGroups?: unknown[];
};

async function query(site: string, body: QueryBody): Promise<GscRow[]> {
  const res = await googleFetch<{ rows?: GscRow[] }>(
    `${API}/sites/${encodeURIComponent(site)}/searchAnalytics/query`,
    GOOGLE_SCOPES.searchConsole,
    { method: "POST", body: { dataState: "all", ...body } },
  );
  return res.rows ?? [];
}

const EMPTY: GscTotals = { clicks: 0, impressions: 0, ctr: 0, position: 0 };

async function totals(site: string, range: DateRange): Promise<GscTotals> {
  const [row] = await query(site, { ...range });
  return row ? { clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position } : EMPTY;
}

export type GscSitemap = {
  path: string;
  lastSubmitted?: string;
  lastDownloaded?: string;
  isPending?: boolean;
  errors: number;
  warnings: number;
  submitted: number;
};

async function sitemaps(site: string): Promise<GscSitemap[]> {
  const res = await googleFetch<{
    sitemap?: {
      path: string;
      lastSubmitted?: string;
      lastDownloaded?: string;
      isPending?: boolean;
      errors?: string;
      warnings?: string;
      contents?: { type: string; submitted?: string }[];
    }[];
  }>(`${API}/sites/${encodeURIComponent(site)}/sitemaps`, GOOGLE_SCOPES.searchConsole);
  return (res.sitemap ?? []).map((s) => ({
    path: s.path,
    lastSubmitted: s.lastSubmitted,
    lastDownloaded: s.lastDownloaded,
    isPending: s.isPending,
    errors: Number(s.errors ?? 0),
    warnings: Number(s.warnings ?? 0),
    submitted: (s.contents ?? []).reduce((n, c) => n + Number(c.submitted ?? 0), 0),
  }));
}

/**
 * Requêtes « à portée de main » : déjà vues par Google (impressions) mais
 * classées entre la 5e et la 20e place. Monter de quelques rangs y vaut
 * bien plus qu'ailleurs : sous la 10e place, presque personne ne clique.
 * Triées par impressions, c'est-à-dire par demande réelle.
 */
export function opportunities(rows: GscRow[], limit = 25): GscRow[] {
  return rows
    .filter((r) => r.position >= 4.5 && r.position <= 20 && r.impressions >= 5)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, limit);
}

export type SearchReport = {
  site: string;
  totals: { current: GscTotals; previous: GscTotals };
  byDate: Map<string, GscTotals>;
  queries: GscRow[];
  opportunities: GscRow[];
  pages: GscRow[];
  countries: GscRow[];
  devices: GscRow[];
  sitemaps: GscSitemap[];
};

export function searchReport(period: Period): Promise<SearchReport> {
  const site = gscSiteUrl();
  if (!site) throw new Error("GSC_SITE_URL manquant");
  const { current, previous } = period;
  return memoize(`gsc:${site}:${current.startDate}:${current.endDate}`, async () => {
    const [cur, prev, byDate, queries, pages, countries, devices, maps] = await Promise.all([
      totals(site, current),
      totals(site, previous),
      query(site, { ...current, dimensions: ["date"], rowLimit: 500 }),
      /* 1 000 requêtes : de quoi repérer les opportunités au-delà du top. */
      query(site, { ...current, dimensions: ["query"], rowLimit: 1000 }),
      query(site, { ...current, dimensions: ["page"], rowLimit: 100 }),
      query(site, { ...current, dimensions: ["country"], rowLimit: 20 }),
      query(site, { ...current, dimensions: ["device"], rowLimit: 5 }),
      sitemaps(site),
    ]);
    return {
      site,
      totals: { current: cur, previous: prev },
      byDate: new Map(byDate.map((r) => [r.keys[0], r])),
      queries,
      opportunities: opportunities(queries),
      pages,
      countries,
      devices,
      sitemaps: maps,
    };
  });
}
