import type { ReactNode } from "react";
import { Noto_Sans_Arabic } from "next/font/google";
import SiteHeader, { type NavTexts } from "@/components/site/SiteHeader";
import SiteFooter, { type FooterContent } from "@/components/site/SiteFooter";
import SitePromo from "@/components/site/SitePromo";
import SocialRail from "@/components/site/SocialRail";
import ScrollEffects from "@/components/ScrollEffects";
import { getMenu } from "@/lib/cms/collections";
import { getSettings } from "@/lib/cms/settings";
import { getPublishedCities } from "@/lib/cms/cities";
import {
  FOOTER_COLS,
  FOOTER_CREDIT,
  FOOTER_CTA,
  FOOTER_LEGAL,
  FOOTER_SEO,
  SETTINGS,
} from "@/data/content/site";
import { DEFAULT_LOCALE, LOCALE_INFO, type ForeignLocale, type Locale } from "@/i18n/config";
import { getUi, setRequestLocale } from "@/i18n/server";
import { localeContent, localizeHrefs, onlyTranslated } from "@/i18n/content";
import { LocaleProvider } from "@/i18n/client";
import { navTexts } from "./navMeta";
import c from "./chrome.module.css";

/* Police des pages en arabe (Poppins n'a pas l'alphabet arabe). Pas de
   préchargement : elle n'est téléchargée que sur les pages en arabe. */
const arabic = Noto_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: false,
});

/** Pied de page d'une autre langue : textes traduits, liens localisés, liens
 *  vers les pages restées en français retirés des listes. */
function localeFooter(locale: ForeignLocale): FooterContent {
  const t = localizeHrefs(localeContent(locale).footer, locale);
  return {
    ...t,
    cols: t.cols.map((col) => ({ ...col, links: onlyTranslated(col.links, locale) })),
    seo: { ...t.seo, searches: onlyTranslated(t.seo.searches, locale) },
  };
}

/**
 * Habillage de la vitrine (bandeau promo, en-tête, pied de page, rail des
 * réseaux), dans une langue. Pose la langue de la requête pour les
 * composants serveur et la transmet aux composants client.
 */
export default async function SiteChrome({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  setRequestLocale(locale);
  const foreign = locale !== DEFAULT_LOCALE;
  const [nav, settings, cities] = await Promise.all([
    getMenu("header", locale),
    getSettings(locale),
    /* Les pages villes n'existent qu'en français. */
    foreign ? Promise.resolve([]) : getPublishedCities(),
  ]);
  /* Réseaux du back office, complétés par ceux du code que la base n'a pas
     encore (YouTube : l'ancien site en ligne ne connaît pas son icône, on ne
     peut l'écrire en base qu'après la mise en ligne de la refonte).
     Un réseau sans adresse réelle ("#") n'est pas affiché. */
  const socials = [
    ...settings.socials,
    ...SETTINGS.socials.filter((s) => !settings.socials.some((d) => d.icon === s.icon)),
  ].filter((s) => /^https?:\/\//.test(s.href));

  const texts: NavTexts = foreign ? localeContent(locale).nav : navTexts();
  const footer: FooterContent = foreign
    ? localeFooter(locale)
    : { cta: FOOTER_CTA, seo: FOOTER_SEO, credit: FOOTER_CREDIT, cols: FOOTER_COLS, legal: FOOTER_LEGAL };
  const info = LOCALE_INFO[locale];

  return (
    <LocaleProvider locale={locale} ui={getUi(locale)}>
      <div
        className={`${c.site} ${locale === "ar" ? `${arabic.variable} ${c.rtl}` : ""}`}
        lang={foreign ? info.hreflang : undefined}
        dir={foreign ? info.dir : undefined}
      >
        <SitePromo promo={settings.promoBanner} />
        <SiteHeader nav={nav} header={settings.header} contact={settings.contact} navTexts={texts} />
        <main>{children}</main>
        <SiteFooter
          footer={settings.footer}
          contact={settings.contact}
          socials={socials}
          cities={cities}
          content={footer}
        />
        <SocialRail socials={socials} />
        <ScrollEffects />
      </div>
    </LocaleProvider>
  );
}
