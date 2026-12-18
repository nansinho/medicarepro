import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CircleCheck, CircleDashed } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PERIODS, type PeriodDays } from "@/lib/google/period";

/* ============================================================
   Briques des pages « Audience » et « Recherche Google ».
   ============================================================ */

const nf = new Intl.NumberFormat("fr-FR");
const pf = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 0 });
const pf1 = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1 });

export const fmt = {
  n: (v: number) => nf.format(Math.round(v)),
  pct: (v: number) => pf.format(v),
  pct1: (v: number) => pf1.format(v),
  pos: (v: number) => (v ? v.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : "—"),
  duration: (seconds: number) => {
    const s = Math.round(seconds);
    if (s < 60) return `${s} s`;
    return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
  },
};

/** Sélecteur de période : liens (l'état vit dans l'adresse, partageable). */
export function PeriodTabs({ base, days }: { base: string; days: PeriodDays }) {
  return (
    <nav aria-label="Période" className="inline-flex rounded-full border border-border bg-card p-1 shadow-xs">
      {PERIODS.map((d) => (
        <Link
          key={d}
          href={`${base}?periode=${d}`}
          aria-current={d === days ? "page" : undefined}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors",
            d === days
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-secondary hover:text-foreground",
          )}
        >
          {d} jours
        </Link>
      ))}
    </nav>
  );
}

/**
 * Évolution face à la période précédente. `lowerIsBetter` pour la position
 * Google (passer de 12 à 8, c'est monter). Rien d'affiché sans base de
 * comparaison : un « +∞ % » ne dit rien.
 */
export function Delta({
  current,
  previous,
  lowerIsBetter = false,
}: {
  current: number;
  previous: number;
  lowerIsBetter?: boolean;
}) {
  if (!previous) return <span className="text-[color:var(--mp-text-3)]">pas de comparaison possible</span>;
  const change = lowerIsBetter ? previous - current : current - previous;
  const rel = Math.abs((current - previous) / previous);
  if (rel < 0.005) return <span className="text-[color:var(--mp-text-3)]">stable</span>;
  const up = change > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-medium",
        up ? "text-[color:var(--mp-tone-success)]" : "text-destructive",
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {up ? "en hausse" : "en baisse"} de {pf.format(rel)}
    </span>
  );
}

export type ShareRow = {
  key: string;
  label: ReactNode;
  value: number;
  /** Colonne de droite optionnelle (taux d'engagement, position…). */
  aside?: ReactNode;
};

/**
 * Répartition : libellé, barre de proportion (une teinte), valeur, part.
 * Les parts sont calculées sur `total` quand il est donné (total réel de
 * la période), sinon sur la somme des lignes affichées.
 */
export function ShareList({
  rows,
  total,
  asideLabel,
  empty = "Aucune donnée sur la période.",
}: {
  rows: ShareRow[];
  total?: number;
  asideLabel?: string;
  empty?: string;
}) {
  const sum = total ?? rows.reduce((s, r) => s + r.value, 0);
  if (rows.length === 0 || sum === 0) {
    return <p className="px-5 py-6 text-[13px] text-muted-foreground">{empty}</p>;
  }
  return (
    <div className="flex flex-col">
      {asideLabel && (
        <div className="flex justify-end px-5 pb-1 text-2xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          {asideLabel}
        </div>
      )}
      <ul className="divide-y divide-border">
        {rows.map((r) => {
          const share = r.value / sum;
          return (
            <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_88px_auto] items-center gap-x-3 px-5 py-2">
              <div className="min-w-0">
                <div className="truncate text-[13px] text-foreground">{r.label}</div>
                <div className="mt-1 h-1.5 rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(share * 100, share > 0 ? 1.5 : 0)}%` }}
                  />
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-[13px] tabular-nums text-foreground">{nf.format(r.value)}</div>
                <div className="font-mono text-2xs tabular-nums text-muted-foreground">{pf.format(share)}</div>
              </div>
              <div className="min-w-[3.5rem] text-right font-mono text-xs tabular-nums text-muted-foreground">
                {r.aside}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Carte titrée d'un tableau de bord. */
export function InsightCard({
  title,
  icon: Icon,
  hint,
  className,
  children,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle>
          {Icon && <Icon className="size-4 text-[color:var(--mp-blue-mid)]" />}
          {title}
        </CardTitle>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </CardHeader>
      {children}
    </Card>
  );
}

export type SetupStep = { label: ReactNode; done: boolean; detail?: ReactNode };

/** Étapes de branchement, cochées selon ce qui est réellement configuré. */
export function SetupGuide({ title, intro, steps }: { title: string; intro: ReactNode; steps: SetupStep[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <span className="text-xs text-muted-foreground">
          {steps.filter((s) => s.done).length} / {steps.length} étapes faites
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="max-w-[80ch] text-[13px] leading-relaxed text-muted-foreground">{intro}</p>
        <ol className="flex flex-col gap-3">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              {s.done ? (
                <CircleCheck className="mt-0.5 size-[18px] flex-none text-[color:var(--mp-tone-success)]" aria-label="Fait" />
              ) : (
                <CircleDashed className="mt-0.5 size-[18px] flex-none text-muted-foreground" aria-label="À faire" />
              )}
              <div className="min-w-0 text-[13px] leading-relaxed">
                <div className={cn("font-medium", s.done ? "text-muted-foreground line-through decoration-1" : "text-foreground")}>
                  {i + 1}. {s.label}
                </div>
                {s.detail && !s.done && <div className="mt-0.5 text-muted-foreground">{s.detail}</div>}
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

/** Adresse e-mail technique, copiable d'un clic (sélection totale). */
export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="select-all rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground [overflow-wrap:anywhere]">
      {children}
    </code>
  );
}
