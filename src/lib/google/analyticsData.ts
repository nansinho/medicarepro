import "server-only";
import { splitLocale, type Locale } from "@/i18n/config";
import { GOOGLE_SCOPES, googleFetch, memoize } from "./auth";
import { daysOf, type DateRange, type Period } from "./period";

/* ============================================================
   Google Analytics 4 (API Data) : qui visite medicarepro.fr, d'où
   ces visiteurs arrivent, ce qu'ils lisent et ce qu'ils font.

   Propriété : GA_PROPERTY_ID, l'identifiant NUMÉRIQUE de la propriété
   (Administration > Paramètres de la propriété), à ne pas confondre
   avec l'ID de mesure « G-XXXX » du flux web, qui sert au traceur.

   Rappel honnête affiché dans la page : seuls les visiteurs qui ont
   ACCEPTÉ la mesure d'audience sont comptés (bannière CNIL). Les
   chiffres sont donc un plancher, pas un total.
   ============================================================ */

const API = "https://analyticsdata.googleapis.com/v1beta";

export function gaPropertyId(): string | undefined {
  const v = process.env.GA_PROPERTY_ID?.trim().replace(/^properties\//, "");
  return v || undefined;
}

type RunReportBody = {
  dateRanges?: DateRange[];
  dimensions?: { name: string }[];
  metrics: { name: string }[];
  limit?: number;
  orderBys?: unknown[];
  dimensionFilter?: unknown;
};

type ApiReport = {
  dimensionHeaders?: { name: string }[];
  metricHeaders?: { name: string }[];
  rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[];
};

/** Ligne aplatie : dimensions et mesures par nom. */
export type GaRow = { dims: Record<string, string>; m: Record<string, number> };

/** Transforme la réponse de l'API en lignes nommées (exporté pour les tests). */
export function flatten(report: ApiReport): GaRow[] {
  const dn = (report.dimensionHeaders ?? []).map((h) => h.name);
  const mn = (report.metricHeaders ?? []).map((h) => h.name);
  return (report.rows ?? []).map((row) => ({
    dims: Object.fromEntries(dn.map((n, i) => [n, row.dimensionValues?.[i]?.value ?? ""])),
    m: Object.fromEntries(mn.map((n, i) => [n, Number(row.metricValues?.[i]?.value ?? 0)])),
  }));
}

async function run(property: string, body: RunReportBody): Promise<GaRow[]> {
  return flatten(
    await googleFetch<ApiReport>(`${API}/properties/${property}:runReport`, GOOGLE_SCOPES.analytics, {
      method: "POST",
      body,
    }),
  );
}

const byMetric = (name: string) => [{ metric: { metricName: name }, desc: true }];

export const TOTAL_METRICS = [
  "activeUsers",
  "newUsers",
  "sessions",
  "screenPageViews",
  "engagementRate",
  "averageSessionDuration",
] as const;
export type TotalMetric = (typeof TOTAL_METRICS)[number];
export type GaTotals = Record<TotalMetric, number>;

const ZERO: GaTotals = {
  activeUsers: 0,
  newUsers: 0,
  sessions: 0,
  screenPageViews: 0,
  engagementRate: 0,
  averageSessionDuration: 0,
};

/**
 * Événements suivis par le traceur du site (src/components/analytics) et
 * par la mesure améliorée de GA4. Seuls ceux-ci sont remontés : le reste
 * (page_view, scroll, session_start…) est du bruit pour cette page.
 */
export const TRACKED_EVENTS: Record<string, string> = {
  signup_click: "Clic vers l'inscription",
  login_click: "Clic vers la connexion au logiciel",
  contact_cta_click: "Clic vers la page contact (démo, question)",
  contact_click: "Clic téléphone ou e-mail",
  form_submit: "Formulaire envoyé (contact)",
  language_switch: "Changement de langue",
  file_download: "Téléchargement",
};

/** Vues par langue du site, d'après le préfixe de l'adresse (/en, /ar…). */
export function viewsByLocale(pages: GaRow[]): Map<Locale, number> {
  const out = new Map<Locale, number>();
  for (const p of pages) {
    const { locale } = splitLocale(p.dims.pagePath || "/");
    out.set(locale, (out.get(locale) ?? 0) + (p.m.screenPageViews ?? 0));
  }
  return out;
}

export type AudienceReport = {
  property: string;
  totals: { current: GaTotals; previous: GaTotals };
  /** Visiteurs par jour, jours sans visite compris (valeur 0). */
  byDate: { day: string; users: number; sessions: number }[];
  channels: GaRow[];
  sources: GaRow[];
  countries: GaRow[];
  cities: GaRow[];
  devices: GaRow[];
  languages: GaRow[];
  newVsReturning: GaRow[];
  pages: GaRow[];
  landings: GaRow[];
  events: GaRow[];
  locales: Map<Locale, number>;
  realtime: number;
};

export function audienceReport(period: Period): Promise<AudienceReport> {
  const property = gaPropertyId();
  if (!property) throw new Error("GA_PROPERTY_ID manquant");
  const range = [period.current];
  return memoize(`ga:${property}:${period.current.startDate}:${period.current.endDate}`, async () => {
    const [
      totals,
      byDate,
      channels,
      sources,
      countries,
      cities,
      devices,
      languages,
      newVsReturning,
      pages,
      landings,
      events,
      realtime,
    ] = await Promise.all([
      /* Deux périodes dans la même requête : l'API ajoute la dimension
         « dateRange » (date_range_0 = courante, date_range_1 = précédente). */
      run(property, {
        dateRanges: [period.current, period.previous],
        metrics: TOTAL_METRICS.map((name) => ({ name })),
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "date" }],
        metrics: [{ name: "activeUsers" }, { name: "sessions" }],
        limit: 400,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "sessionDefaultChannelGroup" }],
        metrics: [{ name: "sessions" }, { name: "activeUsers" }, { name: "engagementRate" }],
        orderBys: byMetric("sessions"),
        limit: 12,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "sessionSourceMedium" }],
        metrics: [{ name: "sessions" }, { name: "engagementRate" }],
        orderBys: byMetric("sessions"),
        limit: 20,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "countryId" }],
        metrics: [{ name: "activeUsers" }],
        orderBys: byMetric("activeUsers"),
        limit: 15,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "city" }, { name: "countryId" }],
        metrics: [{ name: "activeUsers" }],
        orderBys: byMetric("activeUsers"),
        limit: 15,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "deviceCategory" }],
        metrics: [{ name: "activeUsers" }],
        orderBys: byMetric("activeUsers"),
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "languageCode" }],
        metrics: [{ name: "activeUsers" }],
        orderBys: byMetric("activeUsers"),
        limit: 10,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "newVsReturning" }],
        metrics: [{ name: "activeUsers" }],
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "pagePath" }],
        metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }],
        orderBys: byMetric("screenPageViews"),
        limit: 500,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "landingPage" }],
        metrics: [{ name: "sessions" }, { name: "engagementRate" }],
        orderBys: byMetric("sessions"),
        limit: 15,
      }),
      run(property, {
        dateRanges: range,
        dimensions: [{ name: "eventName" }],
        metrics: [{ name: "eventCount" }, { name: "totalUsers" }],
        dimensionFilter: {
          filter: {
            fieldName: "eventName",
            inListFilter: { values: Object.keys(TRACKED_EVENTS) },
          },
        },
        orderBys: byMetric("eventCount"),
      }),
      googleFetch<ApiReport>(`${API}/properties/${property}:runRealtimeReport`, GOOGLE_SCOPES.analytics, {
        method: "POST",
        body: { metrics: [{ name: "activeUsers" }] },
      }).then((r) => flatten(r)[0]?.m.activeUsers ?? 0),
    ]);

    const pick = (tag: string): GaTotals => {
      const row = totals.find((r) => r.dims.dateRange === tag) ?? (tag === "date_range_0" && !totals[0]?.dims.dateRange ? totals[0] : undefined);
      return row ? { ...ZERO, ...(row.m as Partial<GaTotals>) } : ZERO;
    };

    const perDay = new Map(byDate.map((r) => [r.dims.date, r]));
    return {
      property,
      totals: { current: pick("date_range_0"), previous: pick("date_range_1") },
      byDate: daysOf(period.current).map((day) => {
        const r = perDay.get(day.replaceAll("-", ""));
        return { day, users: r?.m.activeUsers ?? 0, sessions: r?.m.sessions ?? 0 };
      }),
      channels,
      sources,
      countries,
      cities,
      devices,
      languages,
      newVsReturning,
      pages: pages.slice(0, 25),
      landings,
      events,
      locales: viewsByLocale(pages),
      realtime,
    };
  });
}
