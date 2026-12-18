"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { splitLocale } from "@/i18n/config";
import ConsentBanner from "./ConsentBanner";
import {
  OPEN_EVENT,
  clearAnalyticsCookies,
  parseConsent,
  readRawConsent,
  saveConsent,
  subscribeConsent,
  type Consent,
} from "./consent";
import { classifyClick } from "./track";

/* ============================================================
   Mesure d'audience de la vitrine.

   Monté une fois par le layout racine. Sans ID de mesure
   (NEXT_PUBLIC_GA_MEASUREMENT_ID), il ne rend RIEN : ni bannière ni
   script, puisqu'aucun cookie n'est déposé. Le back office (/admin)
   n'est jamais mesuré : on n'y compte pas l'équipe.
   ============================================================ */

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

/** Les cookies _ga vivent 13 mois au plus (CNIL), pas les 2 ans par défaut. */
const COOKIE_EXPIRES_S = 13 * 30 * 24 * 60 * 60;

/* Ni le back office (on n'y compte pas l'équipe), ni l'espace abonné :
   ses adresses portent des identifiants de facture, qui n'ont rien à faire
   chez Google. */
const UNTRACKED = ["/admin", "/mon-abonnement"];

function isTrackedPath(pathname: string): boolean {
  return !UNTRACKED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/* Côté serveur (et au premier rendu d'hydratation), le choix n'est pas
   connu : rien n'est affiché, pour que le HTML soit identique des deux côtés. */
const UNKNOWN = "\u0000inconnu";
const serverSnapshot = () => UNKNOWN;

export default function Analytics({ gaId }: { gaId?: string }) {
  const pathname = usePathname() || "/";
  const raw = useSyncExternalStore(subscribeConsent, () => readRawConsent() ?? "", serverSnapshot);
  const consent: Consent | null | undefined = useMemo(
    () => (raw === UNKNOWN ? undefined : parseConsent(raw || null)),
    [raw],
  );
  /* Panneau détaillé ouvert (bouton « Personnaliser » ou lien du pied de
     page). Sans choix valide, le bandeau simple s'affiche de lui-même. */
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setSettingsOpen(true);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  const granted = Boolean(gaId && consent?.analytics);
  const tracked = isTrackedPath(pathname);

  /* Retrait (ou rétablissement) du consentement sur une page où le traceur
     est déjà chargé : on coupe l'envoi et on efface les cookies. Le traceur
     chargé sur le site reste en mémoire si l'on passe ensuite (bouton
     Retour) vers le back office ou l'espace abonné : l'envoi y est coupé. */
  useEffect(() => {
    if (!gaId || consent === undefined) return;
    const flag = `ga-disable-${gaId}` as const;
    (window as unknown as Record<string, boolean>)[flag] = !granted || !tracked;
    window.gtag?.("consent", "update", { analytics_storage: granted ? "granted" : "denied" });
    if (!granted) clearAnalyticsCookies();
  }, [gaId, granted, consent, tracked]);

  /* Clics vers l'inscription, la connexion, le contact, la langue. */
  useEffect(() => {
    if (!granted) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !window.gtag) return;
      const event = classifyClick(
        {
          href: a.href,
          text: a.textContent ?? "",
          hreflang: a.getAttribute("hreflang"),
          current: a.getAttribute("aria-current") === "true" || a.getAttribute("aria-current") === "page",
        },
        new URL(window.location.href),
      );
      if (event) window.gtag("event", event.name, event.params);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [granted]);

  const decide = useCallback((analytics: boolean) => {
    saveConsent(analytics);
    setSettingsOpen(false);
  }, []);

  if (!gaId || !tracked) return null;

  const locale = splitLocale(pathname).locale;

  return (
    <>
      {granted && (
        <>
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
gtag('js',new Date());
gtag('config',${JSON.stringify(gaId)},{cookie_expires:${COOKIE_EXPIRES_S},allow_google_signals:false,allow_ad_personalization_signals:false});`}
          </Script>
          <Script
            id="ga-lib"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
          />
        </>
      )}
      {consent !== undefined && (settingsOpen || consent === null) && (
        <ConsentBanner
          locale={locale}
          view={settingsOpen ? "settings" : "banner"}
          analyticsOn={consent?.analytics ?? false}
          onAccept={() => decide(true)}
          onRefuse={() => decide(false)}
          onSave={decide}
          onCustomize={() => setSettingsOpen(true)}
          onBack={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}
