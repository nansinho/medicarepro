/* ============================================================
   Périodes des tableaux de bord (Audience, Recherche Google).
   Les deux pages partagent les mêmes fenêtres : 7, 28 ou 90 jours
   pleins, jusqu'à HIER (la journée en cours est toujours partielle),
   comparées aux mêmes nombres de jours juste avant.
   Dates calculées à l'heure de Paris, comme les rapports Google
   réglés sur le fuseau de la propriété.
   ============================================================ */

export const PERIODS = [7, 28, 90] as const;
export type PeriodDays = (typeof PERIODS)[number];

export type DateRange = { startDate: string; endDate: string };
export type Period = { days: PeriodDays; current: DateRange; previous: DateRange };

export function parsePeriod(value: string | string[] | undefined): PeriodDays {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return (PERIODS as readonly number[]).includes(n) ? (n as PeriodDays) : 28;
}

/** "2026-12-18" à l'heure de Paris pour un instant donné. */
export function parisDay(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** Décale une date AAAA-MM-JJ d'un nombre de jours (calcul en UTC pur). */
export function shiftDay(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function periodFor(days: PeriodDays, now: Date = new Date()): Period {
  const end = shiftDay(parisDay(now), -1);
  const start = shiftDay(end, -(days - 1));
  return {
    days,
    current: { startDate: start, endDate: end },
    previous: { startDate: shiftDay(start, -days), endDate: shiftDay(start, -1) },
  };
}

/** Tous les jours d'une période, dans l'ordre (axe des courbes). */
export function daysOf(range: DateRange): string[] {
  const out: string[] = [];
  for (let d = range.startDate; d <= range.endDate; d = shiftDay(d, 1)) out.push(d);
  return out;
}

/** Variation relative, ou null quand la période précédente est vide. */
export function delta(current: number, previous: number): number | null {
  if (!previous) return null;
  return (current - previous) / previous;
}
