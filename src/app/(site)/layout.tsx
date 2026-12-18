import SiteChrome from "@/components/site/SiteChrome";

/** Layout de l'espace public (vitrine) en français : bandeau promo, en-tête et
 *  pied de page partagés, alimentés par les menus et réglages du CMS. Les
 *  autres langues ont le même habillage sous /en, /es… (app/(intl)). */
export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteChrome locale="fr">{children}</SiteChrome>;
}
