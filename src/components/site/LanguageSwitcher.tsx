"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Caret, Check, Globe } from "@/components/icons";
import { LOCALES, LOCALE_INFO, switchLocaleHref } from "@/i18n/config";
import { useLocale, useUi } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import c from "./chrome.module.css";

const cx = (...v: (string | false | undefined)[]) => v.filter(Boolean).join(" ");

/**
 * Sélecteur de langue de l'en-tête : un bouton (globe + code de la langue)
 * qui déplie la liste des langues sous lui. Chaque langue mène à la même
 * page traduite, ou à l'accueil de la langue si la page n'existe qu'en
 * français (blog, pages villes).
 */
export function LanguageMenu() {
  const pathname = usePathname();
  const locale = useLocale();
  const ui = useUi();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  /* Changement de page : la liste se referme. */
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  return (
    <div className={cx(c.lang, open && c.open)} ref={ref}>
      <button
        type="button"
        className={c.langBtn}
        aria-expanded={open}
        aria-controls="langues"
        aria-label={fmt(ui.header.languageAria, { name: LOCALE_INFO[locale].name })}
        onClick={() => setOpen((v) => !v)}
      >
        <Globe aria-hidden="true" />
        <span>{LOCALE_INFO[locale].short}</span>
        <Caret aria-hidden="true" className={c.langCaret} />
      </button>
      <div id="langues" className={c.langMenu} hidden={!open}>
        <p className={c.langTitle}>{ui.header.languageLabel}</p>
        <ul>
          {LOCALES.map((l) => (
            <li key={l}>
              <Link
                href={switchLocaleHref(pathname, l)}
                hrefLang={LOCALE_INFO[l].hreflang}
                lang={LOCALE_INFO[l].hreflang}
                className={cx(c.langItem, l === locale && c.cur)}
                aria-current={l === locale ? "true" : undefined}
                onClick={() => setOpen(false)}
              >
                <span className={c.langCode}>{LOCALE_INFO[l].short}</span>
                <span>{LOCALE_INFO[l].name}</span>
                {l === locale && <Check aria-hidden="true" className={c.langCheck} />}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Les langues en liens à plat (menu mobile, pied de page). */
export function LanguageLinks({ className, label }: { className?: string; label: string }) {
  const pathname = usePathname();
  const locale = useLocale();
  return (
    <nav className={className} aria-label={label}>
      <Globe aria-hidden="true" />
      {LOCALES.map((l) => (
        <Link
          key={l}
          href={switchLocaleHref(pathname, l)}
          hrefLang={LOCALE_INFO[l].hreflang}
          lang={LOCALE_INFO[l].hreflang}
          aria-current={l === locale ? "true" : undefined}
        >
          {LOCALE_INFO[l].name}
        </Link>
      ))}
    </nav>
  );
}
