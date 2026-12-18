import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import { Mail, MapPin, Phone, ShieldCheck } from "@/components/icons";
import type { CityListItem } from "@/lib/cms/cities";
import type {
  FOOTER_CREDIT,
  FOOTER_CTA,
  FOOTER_SEO,
  FooterCol,
} from "@/data/content/site";
import { fmt } from "@/i18n/format";
import { getUi, lp } from "@/i18n/server";
import { Icon } from "./icon";
import { fr } from "./Kit";
import { LanguageLinks } from "./LanguageSwitcher";
import CookieSettingsButton from "@/components/analytics/CookieSettingsButton";
import { measurementId } from "@/components/analytics/config";
import f from "./footer.module.css";

type FooterSettings = {
  tagline: string;
  badges: { icon: string | null; label: string }[];
  copyright: string;
};
type ContactSettings = { phone: string; phoneHref: string; email: string; address: string };
type SocialLink = { label: string; icon: string; href: string };
type Col = FooterCol;

/** Textes et liens du pied de page, dans la langue de la page. */
export type FooterContent = {
  cta: typeof FOOTER_CTA;
  seo: typeof FOOTER_SEO;
  credit: typeof FOOTER_CREDIT;
  cols: FooterCol[];
  legal: { label: string; href: string }[];
};

function LinkCol({ col }: { col: Col }) {
  return (
    <nav className={f.col} aria-label={col.title}>
      <h2>{col.title}</h2>
      <ul>
        {col.links.map((l) => (
          <li key={l.label}>
            <Link href={l.href}>{fr(l.label)}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function SiteFooter({
  footer,
  contact,
  socials,
  cities,
  content,
}: {
  footer: FooterSettings;
  contact: ContactSettings;
  socials: SocialLink[];
  /** Villes publiées : maillage interne vers les pages locales. */
  cities: CityListItem[];
  content: FooterContent;
}) {
  const ui = getUi();
  const { cta: FOOTER_CTA, seo: FOOTER_SEO, credit: FOOTER_CREDIT, cols: COLS, legal: LEGAL } = content;
  return (
    <footer className={f.foot}>
      <div className={f.w}>
        {/* Bandeau d'appel */}
        <div className={f.cta}>
          <div>
            <h2>{fr(FOOTER_CTA.title)}</h2>
            <p>{fr(FOOTER_CTA.text)}</p>
          </div>
          <div className={f.ctaBtns}>
            <Link href={FOOTER_CTA.primary.href} className={`${f.btn} ${f.btnPrimary}`}>
              {FOOTER_CTA.primary.label}
            </Link>
            <Link href={FOOTER_CTA.secondary.href} className={`${f.btn} ${f.btnGhost}`}>
              {FOOTER_CTA.secondary.label}
            </Link>
          </div>
        </div>

        {/* Marque, coordonnées et colonnes de liens */}
        <div className={f.main}>
          <div className={f.brand}>
            <Link href={lp("/")} aria-label={ui.footer.homeAria}>
              <BrandLogo size={40} variant="light" />
            </Link>
            <p>{fr(footer.tagline)}</p>
            <div className={f.meta}>
              {footer.badges.length > 0 && (
                <div className={f.badges}>
                  {footer.badges.map((b) => (
                    <span key={b.label}>
                      <ShieldCheck aria-hidden="true" />
                      {b.label}
                    </span>
                  ))}
                </div>
              )}
              {socials.length > 0 && (
                <div className={f.socials}>
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={fmt(ui.footer.socialAria, { network: s.label })}
                    >
                      <Icon name={s.icon} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {COLS.map((col) => (
            <LinkCol key={col.title} col={col} />
          ))}

          <div className={`${f.col} ${f.colContact}`}>
            <h2>{ui.footer.contactHeading}</h2>
            <ul className={f.contact}>
              <li>
                <i aria-hidden="true">
                  <Phone />
                </i>
                <a href={contact.phoneHref}>
                  <bdi dir="ltr">{contact.phone}</bdi>
                </a>
              </li>
              <li>
                <i aria-hidden="true">
                  <Mail />
                </i>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </li>
              <li>
                <i aria-hidden="true">
                  <MapPin />
                </i>
                <span>
                  {/* Rue, puis code postal et ville sur une ligne insécable
                      (« Bouc-Bel-Air » ne se coupe pas au trait d'union). */}
                  {contact.address.split(/,\s*/).map((part, i) => (
                    <span key={i}>
                      {i > 0 && <br />}
                      {i > 0 ? part.replace(/-/g, "‑") : part}
                    </span>
                  ))}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Référencement : ce que fait le logiciel, en petit */}
        <section className={f.seo} aria-labelledby="footer-seo-title">
          <h2 id="footer-seo-title">{fr(FOOTER_SEO.title)}</h2>
          {FOOTER_SEO.paragraphs.map((p) => (
            <p key={p.slice(0, 32)}>{fr(p)}</p>
          ))}
          {cities.length > 0 && (
            <>
              <h3>{ui.footer.citiesHeading}</h3>
              <ul className={f.searches}>
                {cities.slice(0, 24).map((city) => (
                  <li key={city.slug}>
                    <Link href={`/logiciel-podologue/${city.slug}`}>
                      {fmt(ui.footer.cityLink, { city: city.name })}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3>{FOOTER_SEO.searchesTitle}</h3>
          <ul className={f.searches}>
            {FOOTER_SEO.searches.map((s) => (
              <li key={s.label}>
                <Link href={s.href}>{fr(s.label)}</Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Barre légale et crédit */}
        <div className={f.bottom}>
          <nav className={f.legal} aria-label={ui.footer.legalAria}>
            <span>{footer.copyright}</span>
            {LEGAL.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
            {measurementId() && (
              <CookieSettingsButton label={ui.footer.cookieSettings} className={f.cookieBtn} />
            )}
          </nav>
          <LanguageLinks className={f.langs} label={ui.footer.languagesAria} />
          <p className={f.credit} style={{ margin: 0 }}>
            {FOOTER_CREDIT.label}{" "}
            <a href={FOOTER_CREDIT.href} target="_blank" rel="noopener">
              {FOOTER_CREDIT.name}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
