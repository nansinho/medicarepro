import type { Metadata } from "next";
import { Badges, Section } from "@/components/site/Kit";
import PageHead from "@/components/site/PageHead";
import {
  BlogTeaserBlock,
  EssentialsBlock,
  FaqBlock,
  OfferBlock,
  ShowcaseSplit,
} from "@/components/site/Blocks";
import { Calculator, FileSignature, Invoice, Lock, ShieldCheck } from "@/components/icons";
import { getPageSections, pick } from "@/lib/cms/pages";
import { getFaqItems } from "@/lib/cms/collections";
import { getPosts } from "@/lib/cms/posts";
import { pageMetadata } from "@/lib/cms/seo";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getRequestLocale, getUi } from "@/i18n/server";
import type { Ui } from "@/i18n/ui";

export async function generateMetadata(): Promise<Metadata> {
  const metadata = await pageMetadata("/");
  return {
    ...metadata,
    other: {
      ...metadata.other,
      "business-profile-verification": "k1_vrp6F0TcsugRxqjd8HTh1QqP_y2cvZx2ScKWpZmw",
    },
  };
}

/* Pastilles de conformité sous la photo « complet et conforme ». */
function compliance(t: Ui["home"]["compliance"]) {
  return [
    { label: t.hds, color: "var(--brand-indigo)", icon: <ShieldCheck aria-hidden="true" /> },
    { label: t.rgpd, color: "var(--brand-green-ink)", icon: <Lock aria-hidden="true" /> },
    { label: t.eidas, color: "var(--brand-violet)", icon: <FileSignature aria-hidden="true" /> },
    { label: t.vitale, color: "var(--brand-teal-ink)", icon: <Invoice aria-hidden="true" /> },
    { label: t.fec, color: "var(--brand-amber-ink)", icon: <Calculator aria-hidden="true" /> },
  ];
}

export default async function Home() {
  /* Le blog n'existe qu'en français : ailleurs, pas d'aperçu des articles. */
  const french = getRequestLocale() === DEFAULT_LOCALE;
  const [sections, faqItems, posts] = await Promise.all([
    getPageSections("/"),
    getFaqItems(),
    french ? getPosts() : Promise.resolve([]),
  ]);
  const ui = getUi();
  const hero = pick(sections, "hero_split", "page_hero");
  const essentials = pick(sections, "essentials", "essentials");
  const complete = pick(sections, "complete", "showcase");
  const offer = pick(sections, "offer", "offer_band");
  const included = pick(sections, "included", "showcase");
  const charge = pick(sections, "charge", "showcase");
  const why = pick(sections, "why", "showcase");
  const faq = pick(sections, "faq", "faq");
  const blog = pick(sections, "blog", "blog_teaser");

  return (
    <>
      <PageHead content={hero} variant={0} />

      <Section tint="sky" edge={0} center>
        <EssentialsBlock content={essentials} />
      </Section>

      <Section>
        <ShowcaseSplit
          content={complete}
          variant={0}
          visualAfter={<Badges items={compliance(ui.home.compliance)} />}
        />
      </Section>

      <Section tint="white" tight>
        <OfferBlock content={offer} />
      </Section>

      <Section tint="blue" edge={1}>
        <ShowcaseSplit content={included} variant={1} phone />
      </Section>

      <Section tint="violet" edge={2}>
        <ShowcaseSplit content={charge} variant={1} />
      </Section>

      <Section>
        <ShowcaseSplit content={why} variant={3} />
      </Section>

      <Section tint="amber" edge={5}>
        <FaqBlock kicker={faq.kicker} title={faq.title} items={faqItems} id="faq" />
      </Section>

      {posts.length > 0 && (
        <Section>
          <BlogTeaserBlock content={blog} posts={posts} />
        </Section>
      )}
    </>
  );
}
