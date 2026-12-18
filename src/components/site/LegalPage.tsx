import Link from "next/link";
import RichTextRenderer from "@/components/cms/RichTextRenderer";
import { getPageSections, pick } from "@/lib/cms/pages";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getRequestLocale, getUi, lp } from "@/i18n/server";
import { Section } from "./Kit";
import PageHead from "./PageHead";
import p from "./prose.module.css";

/**
 * Page légale gérée (CGU, CGV, DPA, confidentialité, cookies, mentions) :
 * en-tête centré, puis le texte riche du CMS en largeur de lecture.
 * Traduite, elle rappelle que seule la version française fait foi.
 */
export default async function LegalPage({
  slug,
}: {
  slug: "/cgu" | "/cgv" | "/dpa" | "/cookies" | "/confidentialite" | "/mentions-legales";
}) {
  const sections = await getPageSections(slug);
  const hero = pick(sections, "hero", "page_hero");
  const body = pick(sections, "body", "rich_text");
  const ui = getUi();
  const translated = getRequestLocale() !== DEFAULT_LOCALE;

  return (
    <>
      <PageHead
        content={hero}
        crumbs={[
          { label: ui.common.home, href: lp("/") },
          { label: ui.crumbs[slug], href: lp(slug) },
        ]}
        tint="blue"
        textOnly
      />
      <Section>
        <div className={p.prose}>
          {translated && (
            <p className={p.notice}>
              {ui.legal.notice}{" "}
              <Link href={slug} hrefLang="fr" lang="fr">
                {ui.legal.noticeLink}
              </Link>
            </p>
          )}
          <RichTextRenderer body={body.body} />
        </div>
      </Section>
    </>
  );
}
