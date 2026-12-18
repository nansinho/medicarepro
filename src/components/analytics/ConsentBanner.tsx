"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LOCALE_INFO, localizePath, type Locale } from "@/i18n/config";
import { CONSENT_MESSAGES } from "./messages";
import s from "./consent.module.css";

/* ============================================================
   Bandeau de consentement : une bande pleine largeur posée en bas
   de l'écran, contenu aligné sur le conteneur de la vitrine. Pas de
   fenêtre centrée, pas de voile sur la page : on peut lire le site
   sans répondre (la CNIL l'autorise, rien n'est déposé en attendant).

   « Accepter » et « Refuser » ont exactement le même poids visuel :
   refuser doit être aussi simple qu'accepter.
   ============================================================ */

type Props = {
  locale: Locale;
  view: "banner" | "settings";
  analyticsOn: boolean;
  onAccept: () => void;
  onRefuse: () => void;
  onSave: (analytics: boolean) => void;
  onCustomize: () => void;
  onBack: () => void;
};

export default function ConsentBanner({
  locale,
  view,
  analyticsOn,
  onAccept,
  onRefuse,
  onSave,
  onCustomize,
  onBack,
}: Props) {
  const t = CONSENT_MESSAGES[locale];
  const dir = LOCALE_INFO[locale].dir;
  const titleId = useId();
  const switchId = useId();
  const [analytics, setAnalytics] = useState(analyticsOn);
  const titleRef = useRef<HTMLHeadingElement>(null);

  /* Panneau rouvert depuis « Gérer les cookies » : le focus clavier y va,
     sinon il resterait sur le lien du pied de page, sous la bande. */
  useEffect(() => {
    if (view === "settings") titleRef.current?.focus();
  }, [view]);

  return (
    <section
      className={s.bar}
      role="region"
      aria-labelledby={titleId}
      dir={dir}
      lang={LOCALE_INFO[locale].hreflang}
      data-rtl={dir === "rtl" || undefined}
    >
      <div className={s.inner}>
        <div className={s.text}>
          <h2 id={titleId} ref={titleRef} tabIndex={-1} className={s.title}>
            {view === "settings" ? t.region : t.title}
          </h2>
          {view === "banner" ? (
            <p className={s.body}>
              {t.body}{" "}
              <a className={s.more} href={localizePath("/cookies", locale)}>
                {t.more}
              </a>
            </p>
          ) : (
            <ul className={s.choices}>
              <li className={s.choice}>
                <div>
                  <p className={s.choiceTitle}>{t.necessaryTitle}</p>
                  <p className={s.choiceBody}>{t.necessaryBody}</p>
                </div>
                <span className={s.always}>{t.alwaysOn}</span>
              </li>
              <li className={s.choice}>
                <div>
                  <label htmlFor={switchId} className={s.choiceTitle}>
                    {t.analyticsTitle}
                  </label>
                  <p className={s.choiceBody}>
                    {t.analyticsBody}{" "}
                    <a className={s.more} href={localizePath("/cookies", locale)}>
                      {t.more}
                    </a>
                  </p>
                </div>
                <button
                  id={switchId}
                  type="button"
                  role="switch"
                  aria-checked={analytics}
                  className={s.switch}
                  onClick={() => setAnalytics((v) => !v)}
                >
                  <span className={s.knob} aria-hidden="true" />
                </button>
              </li>
            </ul>
          )}
        </div>

        <div className={s.actions}>
          {view === "banner" ? (
            <>
              <button type="button" className={s.btn} onClick={onRefuse}>
                {t.refuse}
              </button>
              <button type="button" className={s.btn} onClick={onAccept}>
                {t.accept}
              </button>
              <button type="button" className={s.link} onClick={onCustomize}>
                {t.customize}
              </button>
            </>
          ) : (
            <>
              <button type="button" className={s.btn} onClick={onRefuse}>
                {t.refuse}
              </button>
              <button type="button" className={s.btn} onClick={onAccept}>
                {t.accept}
              </button>
              <button type="button" className={s.ghost} onClick={() => onSave(analytics)}>
                {t.save}
              </button>
              <button type="button" className={s.link} onClick={onBack}>
                {t.back}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
