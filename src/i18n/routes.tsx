import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteChrome from "@/components/site/SiteChrome";
import NotFoundView from "@/components/site/NotFoundView";
import { pageMetadata } from "@/lib/cms/seo";
import HomePage from "@/app/(site)/page";
import FonctionnalitesPage from "@/app/(site)/fonctionnalites/page";
import BilansPage from "@/app/(site)/bilans/page";
import AvantagesPage from "@/app/(site)/avantages/page";
import TarifsPage from "@/app/(site)/tarifs/page";
import SecuritePage from "@/app/(site)/securite/page";
import AProposPage from "@/app/(site)/a-propos/page";
import ContactPage from "@/app/(site)/contact/page";
import MentionsPage from "@/app/(site)/mentions-legales/page";
import ConfidentialitePage from "@/app/(site)/confidentialite/page";
import CguPage from "@/app/(site)/cgu/page";
import CgvPage from "@/app/(site)/cgv/page";
import DpaPage from "@/app/(site)/dpa/page";
import CookiesPage from "@/app/(site)/cookies/page";
import { TRANSLATED_PATHS, isTranslatedPath, type ForeignLocale, type TranslatedPath } from "./config";
import { setRequestLocale } from "./server";

/* ============================================================
   Routes des langues étrangères (/en, /es, /it, /de, /ar).
   Chaque langue a trois fichiers d'une ligne sous app/(intl)/<langue>/
   qui appellent ces fabriques : les pages sont celles du français,
   rendues après avoir posé la langue de la requête. Toutes sont
   générées à la construction (generateStaticParams), comme en français.
   ============================================================ */

const PAGES: Record<TranslatedPath, () => Promise<ReactNode>> = {
  "/": HomePage,
  "/fonctionnalites": FonctionnalitesPage,
  "/bilans": BilansPage,
  "/avantages": AvantagesPage,
  "/tarifs": TarifsPage,
  "/securite": SecuritePage,
  "/a-propos": AProposPage,
  "/contact": ContactPage,
  "/mentions-legales": MentionsPage,
  "/confidentialite": ConfidentialitePage,
  "/cgu": CguPage,
  "/cgv": CgvPage,
  "/dpa": DpaPage,
  "/cookies": CookiesPage,
};

type PageParams = { params: Promise<{ page?: string[] }> };

/** Chemin français d'une page à partir du segment attrapé : [] → "/". */
async function pathOf(params: PageParams["params"]): Promise<string> {
  const { page = [] } = await params;
  return `/${page.map(decodeURIComponent).join("/")}`;
}

export function localeLayout(locale: ForeignLocale) {
  return function LocaleLayout({ children }: { children: ReactNode }) {
    return <SiteChrome locale={locale}>{children}</SiteChrome>;
  };
}

export function localePage(locale: ForeignLocale) {
  async function Page({ params }: PageParams) {
    const path = await pathOf(params);
    if (!isTranslatedPath(path)) notFound();
    setRequestLocale(locale);
    const Render = PAGES[path];
    return <Render />;
  }

  async function generateMetadata({ params }: PageParams): Promise<Metadata> {
    const path = await pathOf(params);
    return isTranslatedPath(path) ? pageMetadata(path, locale) : {};
  }

  function generateStaticParams() {
    return TRANSLATED_PATHS.map((path) => ({ page: path === "/" ? [] : path.slice(1).split("/") }));
  }

  return { Page, generateMetadata, generateStaticParams };
}

export function localeNotFound(locale: ForeignLocale) {
  return function LocaleNotFound() {
    setRequestLocale(locale);
    return <NotFoundView />;
  };
}
