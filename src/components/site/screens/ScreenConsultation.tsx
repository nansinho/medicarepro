import type { CSSProperties } from "react";
import { getScreens } from "@/i18n/server";
import type { Screens } from "@/i18n/screens";
import { AppIcon } from "./core";

/* ============================================================
   Écran « Nouvelle consultation » de l'application praticien,
   redessiné d'après l'app réelle (menu bleu, en-tête patient,
   types de consultation, bilans, traçabilité du lot stérilisé).
   Cadré comme un zoom sur la page : la colonne de droite de l'app
   (antécédents, historique) resterait cachée par le téléphone.
   Données d'exemple, patiente anonymisée.
   Textes : src/i18n/messages/<langue>/screens.json (consultation).
   ============================================================ */

type Cs = Screens["consultation"];

/* Icône et clé de libellé (consultation.nav) de chaque entrée du menu. */
const NAV: [string, keyof Cs["nav"]][] = [
  ["grid", "dashboard"],
  ["users", "patients"],
  ["cal", "agenda"],
  ["trend", "stats"],
  ["chart", "accounting"],
  ["shield", "traceability"],
  ["build", "practice"],
];

/* Couleur de chaque type, au même rang que consultation.types. */
const TYPE_COLORS = ["#5A5BF1", "#00B477", "#F59C00", "#FF3162", "#8D65FF", "#00C6D1"];

/* Icône et clé de libellé (consultation.bilans) de chaque bilan. */
const BILANS: [string, keyof Cs["bilans"]][] = [
  ["clip", "common"],
  ["move", "static"],
  ["person", "dynamic"],
  ["drop", "trophic"],
  ["heart", "vascular"],
  ["foot", "morphological"],
  ["wrench", "articular"],
  ["bolt", "neurological"],
  ["shoe", "footwear"],
];

/* Icône et clé de libellé (consultation.specific) de chaque bilan spécifique. */
const SPECIFIQUES: [string, keyof Cs["specific"]][] = [
  ["target", "posturology"],
  ["trend", "sport"],
  ["smile", "pediatrics"],
];

const dot = (c: string) => ({ "--d": c }) as CSSProperties;

function Field({ label, value, select }: { label: string; value: string; select?: boolean }) {
  return (
    <div className="cs-field">
      <small>{label}</small>
      <span className="cs-input">
        {value}
        {select && <AppIcon name="chev" />}
      </span>
    </div>
  );
}

export function ConsultationScreen() {
  const t = getScreens().consultation;
  return (
    <div className="win">
      <div className="win-bar">
        <i />
        <i />
        <i />
        <span className="win-url">
          <AppIcon name="lock" />
          {t.url}
        </span>
      </div>
      <div className="cs-app">
        <nav className="cs-nav">
          <span className="cs-logo">
            {/* eslint-disable-next-line @next/next/no-img-element -- SVG statique */}
            <img src="/logo-icon.svg" alt="" />
          </span>
          {NAV.map(([icon, key]) => (
            <a key={key} className={key === "patients" ? "on" : undefined}>
              <AppIcon name={icon} />
              {t.nav[key]}
            </a>
          ))}
          <span className="cs-sp" />
          <i className="cs-round">
            <AppIcon name="help" />
          </i>
          <i className="cs-round">
            <AppIcon name="msg" />
          </i>
        </nav>

        <div className="cs-page">
          <div className="cs-top">
            {t.pageTitle}
            <span className="cs-top-r">
              <i className="cs-ico cs-bell">
                <AppIcon name="bell" />
                <em>1</em>
              </i>
              <i className="cs-ico">
                <AppIcon name="sun" />
              </i>
              <i className="cs-av">{t.userInitials}</i>
            </span>
          </div>

          <div className="cs-body">
            <div className="cs-head">
              <AppIcon name="back" />
              <div>
                <h4>{t.title}</h4>
                <p>
                  <i className="cs-av cs-av-s">{t.patientInitials}</i>
                  <b>{t.patientName}</b> {t.born}
                  <span className="cs-consent">
                    <AppIcon name="shield" />
                    {t.consent}
                  </span>
                </p>
              </div>
              <span className="cs-btn-w">
                <AppIcon name="link" />
                {t.editPatient}
              </span>
            </div>

            <div className="cs-types">
              {t.types.map((label, i) => (
                <span key={label} style={dot(TYPE_COLORS[i])}>
                  {label}
                </span>
              ))}
            </div>

            <div className="cs-grid">
              <div className="cs-col">
                <div className="cs-card cs-list">
                  <h6>
                    {t.bilansTitle}
                    <AppIcon name="chevUp" />
                  </h6>
                  {BILANS.map(([icon, key]) => (
                    <a key={key} className={key === "common" ? "on" : undefined}>
                      <AppIcon name={icon} />
                      {t.bilans[key]}
                    </a>
                  ))}
                </div>
                <div className="cs-card cs-list">
                  <h6>
                    {t.specificTitle}
                    <AppIcon name="chevUp" />
                  </h6>
                  {SPECIFIQUES.map(([icon, key]) => (
                    <a key={key}>
                      <AppIcon name={icon} />
                      {t.specific[key]}
                    </a>
                  ))}
                </div>
                <div className="cs-card cs-list cs-fold">
                  <h6>
                    {t.clinicalTests}
                    <AppIcon name="chev" />
                  </h6>
                </div>
              </div>

              <div className="cs-card cs-form">
                <h5>
                  <AppIcon name="cal" />
                  {t.reasonTitle}
                </h5>
                <div className="cs-trace">
                  <b>
                    <AppIcon name="shield" />
                    {t.trace.title}
                  </b>
                  <p>{t.trace.help}</p>
                  <span className="cs-qr">
                    <AppIcon name="qr" />
                    {t.trace.scan}
                  </span>
                  <p className="cs-or">{t.trace.or}</p>
                  <div className="cs-fields">
                    <Field label={t.trace.autoclave} value={t.trace.choose} select />
                    <Field label={t.trace.cycle} value={t.trace.cyclePlaceholder} />
                    <Field label={t.trace.kitType} value={t.trace.choose} select />
                    <Field label={t.trace.kitNumber} value="" />
                    <span className="cs-link">
                      <AppIcon name="shield" />
                      {t.trace.link}
                    </span>
                  </div>
                </div>

                <div className="cs-row2">
                  <div className="cs-field">
                    <small>{t.dateLabel}</small>
                    <span className="cs-input cs-strong">
                      {t.date}
                      <AppIcon name="cal" />
                    </span>
                  </div>
                  <span className="cs-first">
                    <i />
                    {t.firstVisit}
                  </span>
                </div>

                <div className="cs-field">
                  <small>{t.reasonLabel}</small>
                  <span className="cs-area">
                    <i className="cs-ico">
                      <AppIcon name="spark" />
                    </i>
                    <i className="cs-ico">
                      <AppIcon name="mic" />
                    </i>
                  </span>
                </div>
                <div className="cs-quick">
                  {t.quickLabel}
                  <span style={dot("#6663D6")}>{t.quick[0]}</span>
                  <span style={dot("#00B477")}>{t.quick[1]}</span>
                  <span style={dot("#F59C00")}>{t.quick[2]}</span>
                </div>
                <div className="cs-pain">
                  {t.pain}
                  <span className="cs-btn-w">
                    <AppIcon name="plus" />
                    {t.addPain}
                  </span>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
