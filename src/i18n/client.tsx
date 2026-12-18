"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { DEFAULT_LOCALE, LOCALE_INFO, localizePath, type Locale } from "./config";
import type { Ui } from "./ui";
/* Seul le français est embarqué côté client (valeur par défaut) : les
   autres langues arrivent par le fournisseur, une seule à la fois. */
import frUi from "./messages/fr/ui.json";

/* Langue de la page pour les composants client (en-tête, formulaire,
   recherche…). Posée par l'habillage de la vitrine (SiteChrome). */

type LocaleValue = { locale: Locale; ui: Ui };

const LocaleContext = createContext<LocaleValue>({ locale: DEFAULT_LOCALE, ui: frUi });

export function LocaleProvider({
  locale,
  ui,
  children,
}: {
  locale: Locale;
  ui: Ui;
  children: ReactNode;
}) {
  /* La racine <html> est commune à tout le site (lang="fr") : on la
     met à jour pour les lecteurs d'écran et le correcteur du
     navigateur, et on la remet en français en quittant la langue. */
  useEffect(() => {
    const html = document.documentElement;
    html.lang = LOCALE_INFO[locale].hreflang;
    html.dir = LOCALE_INFO[locale].dir;
    return () => {
      html.lang = "fr";
      html.dir = "ltr";
    };
  }, [locale]);

  return <LocaleContext.Provider value={{ locale, ui }}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

export function useUi(): Ui {
  return useContext(LocaleContext).ui;
}

/** Lien interne dans la langue de la page (voir localizePath). */
export function useLp(): (href: string) => string {
  const locale = useLocale();
  return (href: string) => localizePath(href, locale);
}
