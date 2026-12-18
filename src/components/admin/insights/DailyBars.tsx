"use client";

import { useState } from "react";

/* ============================================================
   Une mesure par jour, en barres (une seule série, une seule teinte).
   Barres fines à bout arrondi posées sur la ligne de base, 2px d'air
   entre elles, quadrillage discret. Survol : la colonne entière est
   la zone de survol (plus large que la barre), l'infobulle donne la
   date en toutes lettres et la valeur. Les données restent lisibles
   sans souris grâce au tableau dépliable sous le graphique.
   ============================================================ */

const nf = new Intl.NumberFormat("fr-FR");
const longDay = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

/** Plafond « rond » de l'axe : 1, 2, 2,5 ou 5 × 10^n. */
export function niceCeil(max: number): number {
  if (max <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (step * pow >= max) return step * pow;
  }
  return 10 * pow;
}

export default function DailyBars({
  points,
  unit,
  caption,
}: {
  points: { day: string; value: number }[];
  /** Unité au pluriel, en minuscules : « visiteurs », « clics ». */
  unit: string;
  caption: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceCeil(Math.max(0, ...points.map((p) => p.value)));
  const ticks = [max, max / 2, 0];
  const total = points.reduce((s, p) => s + p.value, 0);
  const labelEvery = Math.ceil(points.length / 7);

  return (
    <figure className="flex flex-col gap-2">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        {/* Axe vertical : trois repères, texte discret. */}
        <div className="relative h-44 w-8 text-right font-mono text-2xs tabular-nums text-muted-foreground">
          {ticks.map((t, i) => (
            <span
              key={i}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            >
              {nf.format(t)}
            </span>
          ))}
        </div>

        <div className="relative h-44" onMouseLeave={() => setHover(null)}>
          {ticks.map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-border/70"
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]" role="img" aria-label={caption}>
            {points.map((p, i) => (
              <div
                key={p.day}
                className="relative flex h-full min-w-0 flex-1 items-end"
                onMouseEnter={() => setHover(i)}
              >
                <div
                  className="w-full rounded-t-[4px] bg-primary transition-opacity"
                  style={{
                    height: p.value > 0 ? `max(2px, ${(p.value / max) * 100}%)` : 0,
                    opacity: hover === null || hover === i ? 1 : 0.45,
                  }}
                />
              </div>
            ))}
          </div>

          {hover !== null && points[hover] && (
            <div
              className="pointer-events-none absolute z-10 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md"
              style={{
                left: `${((hover + 0.5) / points.length) * 100}%`,
                bottom: "calc(100% + 6px)",
                /* Près des bords, l'infobulle s'ancre sur son côté pour ne pas
                   sortir de la carte. */
                translate:
                  (hover + 0.5) / points.length < 0.15
                    ? "-12px 0"
                    : (hover + 0.5) / points.length > 0.85
                      ? "calc(-100% + 12px) 0"
                      : "-50% 0",
              }}
            >
              <div className="whitespace-nowrap text-muted-foreground first-letter:uppercase">
                {longDay.format(asDate(points[hover].day))}
              </div>
              <div className="whitespace-nowrap font-medium text-foreground">
                <span className="font-mono tabular-nums">{nf.format(points[hover].value)}</span> {unit}
              </div>
            </div>
          )}
        </div>

        {/* Axe des dates : un repère tous les ~7 intervalles. */}
        <div />
        <div className="relative mt-1.5 h-4 font-mono text-2xs tabular-nums text-muted-foreground">
          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <span
                key={p.day}
                className="absolute -translate-x-1/2 whitespace-nowrap"
                style={{ left: `${((i + 0.5) / points.length) * 100}%` }}
              >
                {shortDay.format(asDate(p.day))}
              </span>
            ) : null,
          )}
        </div>
      </div>

      <figcaption className="sr-only">{caption}</figcaption>
      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none hover:text-foreground">
          Voir les chiffres jour par jour ({nf.format(total)} {unit} au total)
        </summary>
        <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-border">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-card">
              <tr className="text-left text-muted-foreground">
                <th className="px-3 py-1.5 font-medium">Jour</th>
                <th className="px-3 py-1.5 text-right font-medium">{unit}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.day} className="border-t border-border">
                  <td className="px-3 py-1 text-foreground first-letter:uppercase">{longDay.format(asDate(p.day))}</td>
                  <td className="px-3 py-1 text-right font-mono tabular-nums text-foreground">{nf.format(p.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
