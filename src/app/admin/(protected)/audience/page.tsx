import type { Metadata } from "next";
import {
  Activity,
  BookOpen,
  DoorOpen,
  ExternalLink,
  Earth,
  Languages,
  MapPin,
  MonitorSmartphone,
  MousePointerClick,
  Navigation,
  Radio,
  Repeat,
  Timer,
  UserPlus,
  Users,
  Eye,
} from "lucide-react";
import { PageHeading, StatBand, Notice, type Stat } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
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
import { LOCALES, LOCALE_INFO } from "@/i18n/config";
import { serviceAccountStatus } from "@/lib/google/auth";
import { audienceReport, gaPropertyId, TRACKED_EVENTS, type AudienceReport } from "@/lib/google/analyticsData";
import {
  channelName,
  countryName,
  deviceName,
  languageName,
  sourceMediumName,
  visitorKind,
} from "@/lib/google/labels";
import { parsePeriod, periodFor } from "@/lib/google/period";

/* ============================================================
   Audience (Google Analytics 4) : qui visite le site, d'où les
   visiteurs arrivent, ce qu'ils lisent, et combien vont jusqu'à
   l'inscription ou la demande de démo.
   ============================================================ */

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Audience du site" };

const BASE = "/admin/audience";
const dateFmt = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" });

function measurementIdStatus(): { ok: boolean; value?: string } {
  const v = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return { ok: Boolean(v && /^G-[A-Z0-9]+$/i.test(v)), value: v || undefined };
}

export default async function AudiencePage({
  searchParams,
}: {
  searchParams: Promise<{ periode?: string | string[] }>;
}) {
  const days = parsePeriod((await searchParams).periode);
  const period = periodFor(days);
  const property = gaPropertyId();
  const propertyValid = Boolean(property && /^\d+$/.test(property));
  const account = serviceAccountStatus();
  const tracker = measurementIdStatus();

  let report: AudienceReport | null = null;
  let error: string | null = null;
  if (propertyValid && account.ok) {
    try {
      report = await audienceReport(period);
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  const header = (
    <PageHeading
      title="Audience du site"
      description="Qui visite medicarepro.fr, d'où viennent les visiteurs, ce qu'ils lisent et ce qu'ils font."
      actions={
        <>
          <PeriodTabs base={BASE} days={days} />
          {propertyValid && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={`https://analytics.google.com/analytics/web/#/p${property}/reports/intelligenthome`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink />
                Google Analytics
              </a>
            </Button>
          )}
        </>
      }
    />
  );

  const trackerWarning = !tracker.ok && (
    <Notice tone="warn" title="Le site ne mesure encore aucune visite">
      {tracker.value ? (
        <>
          L&apos;ID de mesure <Code>{tracker.value}</Code> n&apos;a pas la forme attendue (G-XXXXXXXXXX) : le traceur
          reste coupé.
        </>
      ) : (
        <>
          <Code>NEXT_PUBLIC_GA_MEASUREMENT_ID</Code> n&apos;est pas renseigné : ni traceur ni bandeau cookies sur le
          site. Il est lu à la construction, un redéploiement est nécessaire après l&apos;avoir posé.
        </>
      )}
    </Notice>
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
          title="Brancher Google Analytics"
          intro={
            <>
              Deux choses distinctes : le <strong>traceur</strong> posé sur le site (il compte les visites, après accord du
              visiteur via le bandeau cookies), et la <strong>lecture</strong> des chiffres ici, par le compte de service
              Google qui sert aussi à la page Recherche Google.
            </>
          }
          steps={[
            {
              label: "Propriété Google Analytics 4 et flux web medicarepro.fr créés",
              done: tracker.ok,
              detail: (
                <>
                  analytics.google.com, Administration, Créer une propriété (fuseau Paris, devise euro), puis un flux
                  « Web » sur https://medicarepro.fr. Laisser la mesure améliorée activée.
                </>
              ),
            },
            {
              label: "Traceur activé sur le site (NEXT_PUBLIC_GA_MEASUREMENT_ID)",
              done: tracker.ok,
              detail: (
                <>
                  Copier l&apos;ID de mesure du flux (G-…) dans les variables de Coolify, puis redéployer : le bandeau
                  cookies apparaît alors sur le site.
                </>
              ),
            },
            {
              label: "Identifiant de la propriété renseigné (GA_PROPERTY_ID)",
              done: propertyValid,
              detail: property ? (
                <>
                  <Code>{property}</Code> n&apos;est pas un identifiant numérique de propriété.
                </>
              ) : (
                <>Administration, Paramètres de la propriété : le nombre affiché en haut à droite (ex. 412345678).</>
              ),
            },
            {
              label: "Compte de service et sa clé (GOOGLE_SERVICE_ACCOUNT_KEY_B64)",
              done: account.ok,
              detail:
                !account.ok && account.reason === "invalid" ? (
                  <>La clé fournie est illisible : {account.detail}.</>
                ) : (
                  <>Le même que pour la page Recherche Google ; « Google Analytics Data API » doit être activée sur son projet.</>
                ),
            },
            {
              label: "Compte de service ajouté comme « Lecteur » de la propriété",
              done: false,
              detail: (
                <>
                  Administration, Gestion des accès à la propriété, Ajouter des utilisateurs :{" "}
                  {account.ok ? <Code>{account.email}</Code> : "l'adresse e-mail du compte de service"}, rôle Lecteur.
                </>
              ),
            },
          ]}
        />
        {trackerWarning}
      </div>
    );
  }

  const { current, previous } = report.totals;
  const stats: Stat[] = [
    {
      label: "Visiteurs",
      value: fmt.n(current.activeUsers),
      hint: <Delta current={current.activeUsers} previous={previous.activeUsers} />,
      zero: current.activeUsers === 0,
      icon: Users,
      tone: "primary",
    },
    {
      label: "Nouveaux visiteurs",
      value: fmt.n(current.newUsers),
      hint: <Delta current={current.newUsers} previous={previous.newUsers} />,
      zero: current.newUsers === 0,
      icon: UserPlus,
      tone: "sky",
    },
    {
      label: "Visites",
      value: fmt.n(current.sessions),
      hint: <Delta current={current.sessions} previous={previous.sessions} />,
      zero: current.sessions === 0,
      icon: Navigation,
      tone: "navy",
    },
    {
      label: "Pages vues",
      value: fmt.n(current.screenPageViews),
      hint: <Delta current={current.screenPageViews} previous={previous.screenPageViews} />,
      zero: current.screenPageViews === 0,
      icon: Eye,
      tone: "primary",
    },
    {
      label: "Visites engagées",
      value: fmt.pct(current.engagementRate),
      hint: `durée moyenne ${fmt.duration(current.averageSessionDuration)}`,
      zero: current.engagementRate === 0,
      icon: Timer,
      tone: "success",
    },
    {
      label: "En ce moment",
      value: fmt.n(report.realtime),
      hint: "visiteurs, 30 dernières minutes",
      zero: report.realtime === 0,
      icon: Radio,
      tone: "amber",
    },
  ];

  const localeRows = LOCALES.map((l) => ({
    key: l,
    label: `${LOCALE_INFO[l].name} (/${l === "fr" ? "" : l})`,
    value: report.locales.get(l) ?? 0,
  })).filter((r) => r.value > 0);

  const events = Object.entries(TRACKED_EVENTS).map(([name, label]) => {
    const row = report.events.find((e) => e.dims.eventName === name);
    return { name, label, count: row?.m.eventCount ?? 0, users: row?.m.totalUsers ?? 0 };
  });

  return (
    <div className="flex flex-col gap-4">
      {header}
      {trackerWarning}

      <StatBand stats={stats} />

      <InsightCard
        title="Visiteurs, jour par jour"
        icon={Activity}
        hint={`du ${dateFmt.format(new Date(period.current.startDate))} au ${dateFmt.format(new Date(period.current.endDate))}`}
      >
        <CardContent>
          <DailyBars
            points={report.byDate.map((d) => ({ day: d.day, value: d.users }))}
            unit="visiteurs"
            caption={`Visiteurs par jour sur ${days} jours`}
          />
        </CardContent>
      </InsightCard>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <InsightCard title="D'où viennent les visites" icon={Navigation} hint="par canal">
          <ShareList
            rows={report.channels.map((c) => ({
              key: c.dims.sessionDefaultChannelGroup,
              label: channelName(c.dims.sessionDefaultChannelGroup),
              value: c.m.sessions,
              aside: fmt.pct(c.m.engagementRate),
            }))}
            total={current.sessions}
            asideLabel="Engagées"
          />
        </InsightCard>
        <InsightCard title="Sites et moteurs d'origine" icon={ExternalLink} hint="10 premiers">
          <ShareList
            rows={report.sources.slice(0, 10).map((s) => ({
              key: s.dims.sessionSourceMedium,
              label: sourceMediumName(s.dims.sessionSourceMedium),
              value: s.m.sessions,
              aside: fmt.pct(s.m.engagementRate),
            }))}
            total={current.sessions}
            asideLabel="Engagées"
          />
        </InsightCard>
      </div>

      <InsightCard title="Ce que font les visiteurs" icon={MousePointerClick} hint="actions qui mènent à un client">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead className="text-right">Nombre</TableHead>
                <TableHead className="text-right">Visiteurs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((e) => (
                <TableRow key={e.name}>
                  <TableCell className="text-[13px] text-foreground">
                    {e.label} <span className="ml-1 font-mono text-2xs text-muted-foreground">{e.name}</span>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">{fmt.n(e.count)}</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {fmt.n(e.users)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </InsightCard>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <InsightCard title="Pays" icon={Earth}>
          <ShareList
            rows={report.countries.slice(0, 10).map((c) => ({
              key: c.dims.countryId,
              label: countryName(c.dims.countryId),
              value: c.m.activeUsers,
            }))}
            total={current.activeUsers}
          />
        </InsightCard>
        <InsightCard title="Villes" icon={MapPin}>
          <ShareList
            rows={report.cities.slice(0, 10).map((c) => ({
              key: `${c.dims.city}-${c.dims.countryId}`,
              label: c.dims.city === "(not set)" ? "Non déterminée" : c.dims.city,
              value: c.m.activeUsers,
            }))}
            total={current.activeUsers}
          />
        </InsightCard>
        <div className="flex flex-col gap-4">
          <InsightCard title="Appareils" icon={MonitorSmartphone}>
            <ShareList
              rows={report.devices.map((d) => ({
                key: d.dims.deviceCategory,
                label: deviceName(d.dims.deviceCategory),
                value: d.m.activeUsers,
              }))}
            />
          </InsightCard>
          <InsightCard title="Nouveaux ou revenus" icon={Repeat}>
            <ShareList
              rows={report.newVsReturning
                .filter((r) => r.dims.newVsReturning !== "(not set)" && r.dims.newVsReturning !== "")
                .map((r) => ({
                  key: r.dims.newVsReturning,
                  label: visitorKind(r.dims.newVsReturning),
                  value: r.m.activeUsers,
                }))}
            />
          </InsightCard>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <InsightCard title="Langue du site consultée" icon={Languages} hint="pages vues par version">
          <ShareList rows={localeRows} empty="Aucune page vue sur la période." />
        </InsightCard>
        <InsightCard title="Langue des navigateurs" icon={Languages} hint="réglage de l'appareil du visiteur">
          <ShareList
            rows={report.languages.map((l) => ({
              key: l.dims.languageCode,
              label: languageName(l.dims.languageCode),
              value: l.m.activeUsers,
            }))}
            total={current.activeUsers}
          />
        </InsightCard>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <InsightCard title="Pages les plus vues" icon={BookOpen} hint="25 premières">
          <ShareList
            rows={report.pages.map((p) => ({
              key: p.dims.pagePath,
              label: p.dims.pagePath,
              value: p.m.screenPageViews,
              aside: fmt.n(p.m.activeUsers),
            }))}
            total={current.screenPageViews}
            asideLabel="Visiteurs"
          />
        </InsightCard>
        <InsightCard title="Pages d'arrivée" icon={DoorOpen} hint="première page de la visite">
          <ShareList
            rows={report.landings.map((p) => ({
              key: p.dims.landingPage,
              label: p.dims.landingPage === "(not set)" ? "Non déterminée" : p.dims.landingPage,
              value: p.m.sessions,
              aside: fmt.pct(p.m.engagementRate),
            }))}
            total={current.sessions}
            asideLabel="Engagées"
          />
        </InsightCard>
      </div>

      <p className="text-xs text-muted-foreground">
        Seuls les visiteurs qui ont accepté la mesure d&apos;audience dans le bandeau cookies sont comptés : ces chiffres
        sont un minimum, pas un total. Une visite est « engagée » si elle dure plus de 10 secondes, voit deux pages ou
        mène à une action. Données Google Analytics, gardées 15 minutes en mémoire.
      </p>
    </div>
  );
}
