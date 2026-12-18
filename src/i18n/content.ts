import "server-only";
import { z } from "zod";
import {
  FaqItemSchema,
  FeatureItemSchema,
  PricingExampleSchema,
  PricingPlanSchema,
  type FaqItem,
  type FeatureItem,
  type PricingExample,
  type PricingPlan,
} from "@/lib/cms/sections.schema";
import type {
  FOOTER_CREDIT,
  FOOTER_CTA,
  FOOTER_SEO,
  FooterCol,
  MenuItem,
  SETTINGS,
} from "@/data/content/site";
import { existsInLocale, localizePath, type ForeignLocale, type Locale } from "./config";
import en from "./messages/en/content.json";
import es from "./messages/es/content.json";
import it from "./messages/it/content.json";
import de from "./messages/de/content.json";
import ar from "./messages/ar/content.json";

/* ============================================================
   Contenu traduit de la vitrine (une langue par fichier JSON).
   En français, le contenu vient du back office (base) et de son
   repli dans le code ; dans les autres langues il vient de ces
   fichiers, rédigés à partir du français en ligne. La forme suit
   exactement celle du français (même clés de sections, mêmes
   types) : le test i18n-content.test.ts le vérifie.
   ============================================================ */

type Settings = typeof SETTINGS;

export type LocaleContent = {
  pages: Record<string, { title: string; sections: { key: string; type: string; content: unknown }[] }>;
  menus: { header: MenuItem[] };
  settings: Pick<Settings, "header" | "footer" | "sideTabs" | "rating" | "promoBanner">;
  collections: {
    faq: FaqItem[];
    plans: PricingPlan[];
    examples: PricingExample[];
    features: FeatureItem[];
  };
  seo: Record<string, { title: string; description: string }>;
  footer: {
    cta: typeof FOOTER_CTA;
    seo: typeof FOOTER_SEO;
    credit: typeof FOOTER_CREDIT;
    cols: FooterCol[];
    legal: { label: string; href: string }[];
  };
  nav: { meta: Record<string, string>; intro: Record<string, string> };
};

export const LOCALE_CONTENT = { en, es, it, de, ar } as unknown as Record<ForeignLocale, LocaleContent>;

export function localeContent(locale: ForeignLocale): LocaleContent {
  return LOCALE_CONTENT[locale];
}

/** Préfixe de langue sur tous les liens internes d'un contenu (clés
 *  `href`, `teaserHref`, liens du texte riche) vers une page traduite. */
export function localizeHrefs<T>(value: T, locale: Locale): T {
  if (Array.isArray(value)) return value.map((v) => localizeHrefs(v, locale)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      out[key] =
        typeof child === "string" && /href$/i.test(key)
          ? localizePath(child, locale)
          : localizeHrefs(child, locale);
    }
    return out as T;
  }
  return value;
}

/** Retire d'une liste de liens ceux qui mènent à une page absente de la
 *  langue (blog, pages villes, plan du site…). */
export function onlyTranslated<T extends { href: string }>(links: T[], locale: Locale): T[] {
  return links.filter((l) => existsInLocale(l.href, locale));
}

/** Menu d'en-tête d'une langue : entrées absentes retirées ; un groupe
 *  dont la page d'accueil n'existe pas pointe vers son premier lien. */
export function localeMenu(items: MenuItem[], locale: Locale): MenuItem[] {
  return items.flatMap((item) => {
    const children = item.children ? onlyTranslated(item.children, locale) : undefined;
    if (children && children.length > 0) {
      const href = existsInLocale(item.href, locale) ? item.href : children[0].href;
      return [{ ...item, href, children }];
    }
    return existsInLocale(item.href, locale) ? [{ label: item.label, href: item.href }] : [];
  });
}

/** Collections traduites, validées ; null si un fichier est invalide
 *  (l'appelant retombe alors sur le français, la page ne casse pas). */
export function localeCollection<K extends keyof LocaleContent["collections"]>(
  locale: ForeignLocale,
  key: K,
): LocaleContent["collections"][K] | null {
  const schema = {
    faq: FaqItemSchema,
    plans: PricingPlanSchema,
    examples: PricingExampleSchema,
    features: FeatureItemSchema,
  }[key];
  const parsed = z.array(schema as z.ZodType).safeParse(localeContent(locale).collections[key]);
  if (!parsed.success) return null;
  return localizeHrefs(parsed.data, locale) as LocaleContent["collections"][K];
}
