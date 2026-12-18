import type { Metadata } from "next";
import {
  ExternalLink,
  FileSearch,
  Earth,
  Map as MapIcon,
  MonitorSmartphone,
  MousePointerClick,
  Eye,
  Percent,
  Target,
  Trophy,
  Search,
} from "lucide-react";
import { PageHeading, StatBand, Notice, type Stat } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import DailyBars from "@/components/admin/insights/DailyBars";
import {
  Code,
  Delta,
  InsightCard,
  PeriodTabs,
  SetupGuide,
  ShareList,
  fmt,
} from "@/components/admin/insights/parts";
import { serviceAccountStatus } from "@/lib/google/auth";
import { countryName, deviceName } from "@/lib/google/labels";
import { daysOf, parsePeriod, periodFor } from "@/lib/google/period";
import { gscSiteUrl, searchReport, type GscRow, type SearchReport } from "@/lib/google/searchConsole";

/* ============================================================
   Recherche Google (Search Console) : les mots tapés dans Google,
   la place du site dans les résultats, et les mots-clés où quelques
   rangs gagnés rapporteraient le plus.
   ============================================================ */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recherche Google" };

const BASE = "/admin/recherche-google";
const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });

function consoleUrl(site: string) {
  return `https://search.google.com/search-console/performance/search-analytics?resource_id=${encodeURIComponent(site)}`;
}

/** Chemin lisible d'une adresse complète (« https://medicarepro.fr/tarifs » → « /tarifs »). */
function pathOf(url: string): string {
  try {
    const u = new URL(url);
    return decodeURIComponent(u.pathname) + u.search;
  } catch {
    return url;
  }
}

function PositionBadge({ position }: { position: number }) {
  const v = position <= 3 ? "green" : position <= 10 ? "blue" : "gray";
  return <Badge variant={v}>{fmt.pos(position)}</Badge>;
}

export default async function RechercheGooglePage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string | string[] }>;
}) {
  const days = parsePeriod((await searchParams).periode);
  const period = periodFor(days);
  const site = gscSiteUrl();
  const account = serviceAccountStatus();

  let report: SearchReport | null = null;
  let error: string | null = null;
  if (site && account.ok) {
    try {
      report = await searchReport(period);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  const header = (
    <PageHeading
      title="Recherche Google"
      description="Ce que les gens tapent dans Google avant d'arriver sur medicarepro.fr, et la place du site dans les résultats."
      actions={
        <>
          <PeriodTabs base={BASE} days={days} />
          {site && (
            <Button variant="outline" size="sm" asChild>
              <a href={consoleUrl(site)} target="_blank" rel="noreferrer">
                <ExternalLink />
                Search Console
              </a>
            </Button>
          )}
        </>
      }
    />
  );

  if (!report) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        {error && (
          <Notice tone="bad" title="Google n'a pas pu fournir les données">
            {error}
          </Notice>
        )}
        <SetupGuide
          title="Brancher la Search Console"
          intro={
            <>
              La propriété Search Console de medicarepro.fr existe déjà (vérifiée par le DNS du domaine). Il reste à
              autoriser le back office à la lire, avec un compte de service Google. Le même compte servira aussi à la
              page Audience.
            </>
          }
          steps={[
            {
              label: "Propriété Search Console déclarée (GSC_SITE_URL)",
              done: Boolean(site),
              detail: (
                <>
                  Renseigner <Code>GSC_SITE_URL=sc-domain:medicarepro.fr</Code> dans les variables de Coolify.
                </>
              ),
            },
            {
              label: "Compte de service créé et sa clé posée (GOOGLE_SERVICE_ACCOUNT_KEY_B64)",
              done: account.ok,
              detail: account.ok ? undefined : account.reason === "invalid" ? (
                <>La clé fournie est illisible : {account.detail}.</>
              ) : (
                <>
                  Google Cloud Console : créer un projet, y activer « Google Search Console API » et « Google Analytics
                  Data API », créer un compte de service, puis une clé JSON. Encoder le fichier en base64 sur une ligne
                  et le coller dans <Code>GOOGLE_SERVICE_ACCOUNT_KEY_B64</Code>.
                </>
              ),
            },
            {
              label: "Compte de service ajouté en lecture à la propriété",
              done: false,
              detail: (
                <>
                  Search Console, Paramètres, Utilisateurs et autorisations, Ajouter un utilisateur, droit « Restreint » :{" "}
                  {account.ok ? <Code>{account.email}</Code> : "l'adresse e-mail du compte de service"}.
                </>
              ),
            },
          ]}
        />
      </div>
    );
  }

  const { current, previous } = report.totals;
  const stats: Stat[] = [
    {
      label: "Clics depuis Google",
      value: fmt.n(current.clicks),
      hint: <Delta current={current.clicks} previous={previous.clicks} />,
      zero: current.clicks === 0,
      icon: MousePointerClick,
      tone: "primary",
    },
    {
      label: "Affichages dans Google",
      value: fmt.n(current.impressions),
      hint: <Delta current={current.impressions} previous={previous.impressions} />,
      zero: current.impressions === 0,
      icon: Eye,
      tone: "sky",
    },
    {
      label: "Taux de clic",
      value: fmt.pct1(current.ctr),
      hint: <Delta current={current.ctr} previous={previous.ctr} />,
      zero: current.ctr === 0,
      icon: Percent,
      tone: "navy",
    },
    {
      label: "Position moyenne",
      value: fmt.pos(current.position),
      hint: <Delta current={current.position} previous={previous.position} lowerIsBetter />,
      zero: !current.position,
      icon: Trophy,
      tone: "amber",
    },
  ];

  const points = daysOf(period.current).map((day) => ({ day, value: report.byDate.get(day)?.clicks ?? 0 }));
  const topQueries = [...report.queries].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 25);
  const knownClicks = report.queries.reduce((s, q) => s + q.clicks, 0);

  return (
    <div className="flex flex-col gap-4">
      {header}

      <StatBand stats={stats} />

      <InsightCard
        title="Clics depuis Google, jour par jour"
        icon={MousePointerClick}
        hint={`du ${dateFmt.format(new Date(period.current.startDate))} au ${dateFmt.format(new Date(period.current.endDate))}`}
      >
        <CardContent>
          <DailyBars points={points} unit="clics" caption={`Clics depuis Google par jour sur ${days} jours`} />
        </CardContent>
      </InsightCard>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <InsightCard title="Mots-clés à portée de main" icon={Target} hint="entre la 5e et la 20e place">
          <p className="px-5 pb-2 text-xs leading-relaxed text-muted-foreground">
            Google montre déjà le site sur ces recherches, mais trop bas pour qu&apos;on clique : sous la 10e place,
            presque personne ne descend. Une page mieux ciblée ou un article sur ces mots rapporte plus vite que tout
            le reste. Triés par nombre d&apos;affichages, c&apos;est-à-dire par demande réelle.
          </p>
          <QueryTable rows={report.opportunities} empty="Aucun mot-clé entre la 5e et la 20e place sur la période." />
        </InsightCard>

        <InsightCard title="Recherches qui amènent des visiteurs" icon={Search} hint="25 premières, par clics">
          <p className="px-5 pb-2 text-xs leading-relaxed text-muted-foreground">
            Google masque les recherches trop rares pour protéger l&apos;anonymat : ces lignes totalisent{" "}
            {fmt.n(knownClicks)} clics sur {fmt.n(current.clicks)}.
          </p>
          <QueryTable rows={topQueries} empty="Aucune recherche enregistrée sur la période." />
        </InsightCard>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <InsightCard title="Pages qui reçoivent les clics" icon={FileSearch} className="xl:col-span-2">
          <ShareList
            rows={report.pages.slice(0, 15).map((p) => ({
              key: p.keys[0],
              label: (
                <a href={p.keys[0]} target="_blank" rel="noreferrer" className="hover:text-primary">
                  {pathOf(p.keys[0])}
                </a>
              ),
              value: p.clicks,
              aside: fmt.pos(p.position),
            }))}
            total={current.clicks}
            asideLabel="Position"
            empty="Aucun clic sur la période."
          />
        </InsightCard>

        <div className="flex flex-col gap-4">
          <InsightCard title="Pays" icon={Earth}>
            <ShareList
              rows={report.countries.slice(0, 8).map((c) => ({
                key: c.keys[0],
                label: countryName(c.keys[0]),
                value: c.clicks,
              }))}
              total={current.clicks}
              empty="Aucun clic sur la période."
            />
          </InsightCard>
          <InsightCard title="Appareils" icon={MonitorSmartphone}>
            <ShareList
              rows={report.devices.map((d) => ({ key: d.keys[0], label: deviceName(d.keys[0]), value: d.clicks }))}
              total={current.clicks}
              empty="Aucun clic sur la période."
            />
          </InsightCard>
        </div>
      </div>

      <InsightCard title="Sitemaps déclarés à Google" icon={MapIcon}>
        {report.sitemaps.length === 0 ? (
          <CardContent>
            <Notice tone="warn" title="Aucun sitemap déclaré">
              Google découvre les pages plus lentement sans plan du site. Dans Search Console, Sitemaps, ajouter{" "}
              <Code>https://medicarepro.fr/sitemap.xml</Code>.
            </Notice>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Adresse</TableHead>
                  <TableHead className="text-right">Pages déclarées</TableHead>
                  <TableHead className="text-right">Dernière lecture par Google</TableHead>
                  <TableHead className="text-right">État</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.sitemaps.map((s) => (
                  <TableRow key={s.path}>
                    <TableCell className="font-mono text-xs">{s.path}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">{fmt.n(s.submitted)}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {s.lastDownloaded ? dateFmt.format(new Date(s.lastDownloaded)) : "pas encore lu"}
                    </TableCell>
                    <TableCell className="text-right">
                      {s.errors > 0 ? (
                        <Badge variant="red">{s.errors} erreur(s)</Badge>
                      ) : s.isPending ? (
                        <Badge variant="amber">En attente</Badge>
                      ) : s.warnings > 0 ? (
                        <Badge variant="amber">{s.warnings} avertissement(s)</Badge>
                      ) : (
                        <Badge variant="green">Lu sans erreur</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </InsightCard>

      <p className="text-xs text-muted-foreground">
        Données Google Search Console, mises à jour avec deux à trois jours de décalage ; les derniers jours sont encore
        provisoires. Chiffres gardés 15 minutes en mémoire.
      </p>
    </div>
  );
}

function QueryTable({ rows, empty }: { rows: GscRow[]; empty: string }) {
  if (rows.length === 0) return <p className="px-5 pb-5 text-[13px] text-muted-foreground">{empty}</p>;
  return (
    <div className="max-h-[520px] overflow-auto">
      <Table>
        <TableHeader className="sticky top-0 bg-card">
          <TableRow>
            <TableHead className="min-w-[200px]">Recherche</TableHead>
            <TableHead className="text-right">Position</TableHead>
            <TableHead className="text-right">Affichages</TableHead>
            <TableHead className="text-right">Clics</TableHead>
            <TableHead className="text-right">Taux</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((q) => (
            <TableRow key={q.keys[0]}>
              <TableCell className="text-[13px] text-foreground">{q.keys[0]}</TableCell>
              <TableCell className="text-right">
                <PositionBadge position={q.position} />
              </TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums">{fmt.n(q.impressions)}</TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums">{fmt.n(q.clicks)}</TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                {fmt.pct1(q.ctr)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
