import type { CSSProperties } from "react";
import { getScreens } from "@/i18n/server";
import type { Screens } from "@/i18n/screens";
import { AppHead, AppIcon, AppSide, AppWin, Row, u } from "./core";

/* ============================================================
   Écrans du suivi : signature électronique, carte Vitale,
   portail patient, statistiques, bilans chutes et postural,
   tournée à domicile.
   Textes : src/i18n/messages/<langue>/screens.json.
   ============================================================ */

export function SignatureScreen() {
  const s = getScreens();
  const t = s.signature;
  return (
    <AppWin
      url={t.url}
      side={<AppSide on={s.side.items.patients} />}
    >
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip ok">
          <AppIcon name="check" />
          {t.signed}
        </span>
      </AppHead>
      <div className="bil-grid">
        <div className="card">
          <h5>
            {t.documentTitle} <span className="chip grey">{t.documentInfo}</span>
          </h5>
          <div className="doc-t">{t.documentHeading}</div>
          {[96, 88, 92, 64].map((w, i) => (
            <div key={i} className="doc-l" style={{ width: `${w}%` }} />
          ))}
          <ul className="doc-c">
            <li>
              <AppIcon name="check" />
              {t.checks.careInfo}
            </li>
            <li>
              <AppIcon name="check" />
              {t.checks.risksInfo}
            </li>
            <li>
              <AppIcon name="check" />
              {t.checks.recordKept}
            </li>
          </ul>
          <div className="sig-box">
            <small>{t.patientSignature}</small>
            <svg viewBox="0 0 220 60">
              <path
                d="M8 42c14-22 22-30 26-24 5 8-10 26-3 27 9 1 16-26 24-24 7 2-2 20 5 21 8 1 12-17 19-16 6 1 3 13 9 13 9 0 13-14 22-13 8 1 7 11 15 11 10 0 20-8 34-10 12-2 24 0 39 2"
                pathLength={1}
                fill="none"
                stroke="#1C55B4"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{t.signedBy}</span>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <h5>
              {t.esign.title} <span className="chip">{t.esign.standard}</span>
            </h5>
            <Row {...t.esign.signer} />
            <Row {...t.esign.method} />
            <Row {...t.esign.timestamp} />
          </div>
          <div className="card">
            <h5>{t.archive.title}</h5>
            <Row {...t.archive.hash} />
            <Row {...t.archive.storedIn} />
          </div>
          <div className="card grade">
            <h5>
              {t.status.title} <span className="chip ok">{t.status.enforceable}</span>
            </h5>
            <div className="grade-v">
              <b>{t.status.value}</b>
              <span>{t.status.desc}</span>
            </div>
          </div>
        </div>
      </div>
    </AppWin>
  );
}

export function VitaleScreen() {
  const s = getScreens();
  const t = s.vitale;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.billing} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip ok">
          <AppIcon name="check" />
          {t.success}
        </span>
      </AppHead>
      <div className="bil-grid">
        <div className="stack">
          <div className="card">
            <h5>
              {t.cardRead} <span className="chip grey">{t.cardChip}</span>
            </h5>
            <div className="vcard">
              <span className="vcard-chip" />
              <span className="vcard-t">{t.cardBrand}</span>
              <span className="vcard-n">{t.cardName}</span>
              <span className="vcard-id">{t.cardNumber}</span>
            </div>
          </div>
          <div className="card">
            <h5>
              {t.apcv.title} <span className="chip">{t.apcv.chip}</span>
            </h5>
            <Row {...t.apcv.smartphone} />
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <h5>{t.identity.title}</h5>
            <Row {...t.identity.name} />
            <Row {...t.identity.birth} />
            <Row {...t.identity.scheme} />
            <Row {...t.identity.fund} />
          </div>
          <div className="card">
            <h5>{t.rights.title}</h5>
            <Row {...t.rights.healthInsurance} />
            <Row {...t.rights.supplementary} />
          </div>
          <div className="card grade">
            <h5>
              {t.record.title} <span className="chip ok">{t.record.secured}</span>
            </h5>
            <div className="grade-v">
              <b style={{ fontSize: u(22) }}>{t.record.verified}</b>
            </div>
            <p style={{ margin: 0, fontSize: u(11.5) }}>{t.record.ready}</p>
          </div>
        </div>
      </div>
    </AppWin>
  );
}

/* Documents préparés pendant la consultation : icône et ton de la puce de
   statut, dans l'ordre de screens.json (documents.rows). */
const DOCUMENT_ROWS: [string, string][] = [
  ["file", "ok"],
  ["msg", ""],
  ["receipt", "ok"],
  ["person", "grey"],
];

export function DocumentsScreen() {
  const s = getScreens();
  const t = s.documents;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.patients} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip ok">
          <AppIcon name="check" />
          {t.ready}
        </span>
      </AppHead>
      <div className="card" style={{ marginBottom: u(8) }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t.columns.document}</th>
              <th>{t.columns.recipient}</th>
              <th>{t.columns.status}</th>
            </tr>
          </thead>
          <tbody>
            {t.rows.map(({ document, recipient, status }, i) => {
              const [icon, tone] = DOCUMENT_ROWS[i] ?? ["file", ""];
              return (
                <tr key={document} className={i === 1 ? "new" : undefined}>
                  <td>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: u(7), color: "var(--ink)" }}>
                      <AppIcon name={icon} style={{ width: u(14), height: u(14), color: "var(--blue-strong)" }} />
                      {document}
                    </span>
                  </td>
                  <td>{recipient}</td>
                  <td>
                    <span className={`chip${tone ? ` ${tone}` : ""}`}>{status}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="g2">
        <div className="card">
          <h5>
            {t.letter.title} <span className="chip">{t.letter.chip}</span>
          </h5>
          <div className="doc-t">{t.letter.greeting}</div>
          {[94, 86, 62].map((w, i) => (
            <div key={i} className="doc-l" style={{ width: `${w}%` }} />
          ))}
          <p className="muted-l">{t.letter.note}</p>
        </div>
        <div className="card">
          <h5>
            {t.quote.title} <span className="chip ok">{t.quote.signed}</span>
          </h5>
          <Row {...t.quote.item} />
          <Row {...t.quote.signature} />
          <Row {...t.quote.storedIn} />
        </div>
      </div>
    </AppWin>
  );
}

/* Icône et clé de libellé (screens.json, portal.side.items) de chaque entrée. */
const PORTAL_SIDE: [string, keyof Screens["portal"]["side"]["items"]][] = [
  ["home", "home"],
  ["cal", "appointments"],
  ["file", "documents"],
  ["insole", "insoles"],
  ["msg", "messages"],
];

export function PortalScreen() {
  const s = getScreens();
  const t = s.portal;
  const steps = s.common.steps;
  const side = PORTAL_SIDE.map(([icon, key]): [string, string] => [icon, t.side.items[key]]);
  return (
    <AppWin
      url={t.url}
      side={<AppSide on={t.side.items.home} items={side} footer={t.side.footer} initials={t.side.initials} />}
    >
      <AppHead title={t.title} sub={t.sub}>
        <span className="mbtn">
          <AppIcon name="plus" />
          {t.book}
        </span>
      </AppHead>
      <div className="g2" style={{ marginBottom: u(10) }}>
        <div className="card">
          <h5>{t.next.title}</h5>
          <div className="big-v">{t.next.date}</div>
          <p className="muted-l">{t.next.detail}</p>
          <div style={{ display: "flex", gap: u(6), marginTop: u(10) }}>
            <span className="mbtn alt">{t.next.move}</span>
            <span className="mbtn alt">{t.next.addToCalendar}</span>
          </div>
        </div>
        <div className="card">
          <h5>
            {t.insoles.title} <span className="chip">{t.insoles.pair}</span>
          </h5>
          <div className="steps">
            <div className="d">{steps.impression}</div>
            <div className="d">{steps.manufacturing}</div>
            <div className="d">{steps.delivery}</div>
            <div className="c">{steps.check}</div>
          </div>
          <p className="muted-l" style={{ marginTop: u(10) }}>
            {t.insoles.checkPlanned}
          </p>
        </div>
      </div>
      <div className="g2">
        <div className="card">
          <h5>{t.documents.title}</h5>
          <Row {...t.documents.report} />
          <Row label={t.documents.invoice} value={<span className="chip ok">{t.documents.paid}</span>} />
          <Row {...t.documents.consent} />
        </div>
        <div className="card">
          <h5>
            {t.messages.title} <span className="chip">{t.messages.newCount}</span>
          </h5>
          <div className="msg-b">
            <b>{t.messages.from}</b>
            {t.messages.body}
          </div>
        </div>
      </div>
    </AppWin>
  );
}

const CONSULT = [248, 262, 281, 270, 290, 276, 214, 188, 312];

export function StatsScreen() {
  const s = getScreens();
  const t = s.stats;
  const x0 = 30;
  const x1 = 412;
  const y0 = 128;
  const top = 12;
  const max = 320;
  const gw = (x1 - x0) / CONSULT.length;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.dashboard} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="mbtn alt">{t.allPractices}</span>
      </AppHead>
      <div className="g4" style={{ marginBottom: u(12) }}>
        <div className="kpi">
          <small>{t.kpis.consultations.label}</small>
          <b>{t.kpis.consultations.value}</b>
        </div>
        <div className="kpi">
          <small>{t.kpis.orthosisPairs.label}</small>
          <b>{t.kpis.orthosisPairs.value}</b>
        </div>
        <div className="kpi">
          <small>{t.kpis.revenue.label}</small>
          <b>{t.kpis.revenue.value}</b>
        </div>
        <div className="kpi">
          <small>{t.kpis.newPatients.label}</small>
          <b>{t.kpis.newPatients.value}</b>
        </div>
      </div>
      <div className="bil-grid" style={{ gridTemplateColumns: "minmax(0,1.1fr) minmax(0,1fr)" }}>
        <div className="card">
          <h5>{t.chartTitle}</h5>
          <svg className="chart" viewBox="0 0 420 150" style={{ width: "100%", height: "auto", display: "block" }}>
            {[0, 100, 200, 300].map((val) => {
              const y = y0 - (val / max) * (y0 - top);
              return (
                <g key={val}>
                  <line className="gl" x1={x0} x2={x1} y1={y} y2={y} />
                  <text x={x0 - 6} y={y + 3.5} textAnchor="end">
                    {val}
                  </text>
                </g>
              );
            })}
            {CONSULT.map((c, i) => {
              const h = (c / max) * (y0 - top);
              const gx = x0 + i * gw + gw / 2;
              return (
                <g key={i} style={{ "--i": i } as CSSProperties}>
                  <rect className={i === CONSULT.length - 1 ? "b1" : "b2"} x={gx - 11} y={y0 - h} width="22" height={h} rx="3" />
                  <text x={gx} y={y0 + 16} textAnchor="middle">
                    {s.common.monthInitials[i]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="card">
          <h5>
            {t.traceTitle} <span className="chip grey">{t.vigilance}</span>
          </h5>
          <Row label={t.lots[0].label} value={<span className="chip">{t.lots[0].status}</span>} />
          <Row label={t.lots[1].label} value={<span className="chip grey">{t.lots[1].status}</span>} />
          <Row label={t.lots[2].label} value={<span className="chip ok">{t.lots[2].status}</span>} />
          <Row label={t.lots[3].label} value={<span className="chip ok">{t.lots[3].status}</span>} />
        </div>
      </div>
    </AppWin>
  );
}

/* Facteurs cochés, au même rang que chute.risks.items (screens.json). */
const RISKS_ON = [true, true, true, true, true, false, false, false];

export function ChuteScreen() {
  const s = getScreens();
  const t = s.chute;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.bilans} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip warn">
          <AppIcon name="alert" />
          {t.highRisk}
        </span>
      </AppHead>
      <div className="bil-grid">
        <div className="stack">
          <div className="card">
            <h5>{t.tests.title}</h5>
            <Row {...t.tests.tug} />
            <Row {...t.tests.oneLeg} />
            <Row {...t.tests.chairStand} />
            <Row {...t.tests.gaitSpeed} />
          </div>
          <div className="card">
            <h5>
              {t.risks.title} <span className="chip">{t.risks.count}</span>
            </h5>
            <ul className="chk-l">
              {t.risks.items.map((label, i) => {
                const on = RISKS_ON[i];
                return (
                  <li key={label} className={on ? "on" : undefined}>
                    <i>{on && <AppIcon name="check" />}</i>
                    {label}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="stack">
          <div className="card grade">
            <h5>
              {t.classification.title} <span className="chip">{t.classification.auto}</span>
            </h5>
            <div className="grade-v">
              <b>{t.classification.value}</b>
              <span>{t.classification.desc}</span>
            </div>
            <div className="scale4">
              <i className="on" />
              <i className="on" />
              <i className="on" />
              <i />
            </div>
            <div className="scale4-l">
              <span>{t.classification.scale[0]}</span>
              <span>{t.classification.scale[1]}</span>
              <span>{t.classification.scale[2]}</span>
              <span>{t.classification.scale[3]}</span>
            </div>
          </div>
          <div className="card">
            <h5>{t.recommendations.title}</h5>
            <Row {...t.recommendations.footwear} />
            <Row {...t.recommendations.balance} />
            <Row {...t.recommendations.review} />
          </div>
        </div>
      </div>
    </AppWin>
  );
}

/* Icône et ton de chaque capteur, au même rang que posturo.sensors (screens.json). */
const SENSORS: [string, string][] = [
  ["foot", "warn"],
  ["eye", "warn"],
  ["users", "ok"],
  ["shield", "ok"],
];

export function PosturoScreen() {
  const s = getScreens();
  const t = s.posturo;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.bilans} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip ok">
          <AppIcon name="check" />
          {t.saved}
        </span>
      </AppHead>
      <div className="bil-grid" style={{ gridTemplateColumns: "minmax(0,0.8fr) minmax(0,1.2fr)" }}>
        <div className="card">
          <h5>
            {t.frontView} <span className="chip grey">{t.plumbLine}</span>
          </h5>
          <svg className="posture" viewBox="0 0 160 250">
            <line className="plumb" x1="80" y1="6" x2="80" y2="244" />
            <circle className="body" cx="84" cy="30" r="15" />
            <path className="body" d="M84 45v16M52 70l32-9 32 5M84 61l-3 72M81 133l-22 5M81 133l24 3M59 138l-4 50-2 48M105 136l3 50 2 48" />
            <line className="tilt" x1="42" y1="71" x2="126" y2="62" pathLength={1} />
            <line className="tilt" x1="48" y1="140" x2="114" y2="134" pathLength={1} />
            <text x="130" y="60">
              3°
            </text>
            <text x="118" y="133">
              2°
            </text>
          </svg>
        </div>
        <div className="stack">
          <div className="sensors">
            {t.sensors.map(({ label, status }, i) => {
              const [icon, tone] = SENSORS[i];
              return (
                <div key={label} className="sensor">
                  <AppIcon name={icon} />
                  <b>{label}</b>
                  <span className={`chip ${tone}`}>{status}</span>
                </div>
              );
            })}
          </div>
          <div className="card">
            <h5>{t.tests.title}</h5>
            <Row {...t.tests.romberg} />
            <Row {...t.tests.fukuda} />
            <Row {...t.tests.convergence} />
            <Row {...t.tests.oneLeg} />
          </div>
        </div>
      </div>
    </AppWin>
  );
}

/* Heure et ton de chaque visite, au même rang que pwa.visits (screens.json). */
const VISITS: [string, string][] = [
  ["09:00", "ok"],
  ["09:45", "ok"],
  ["10:40", ""],
  ["11:30", "grey"],
];

export function PwaScreen() {
  const s = getScreens();
  const t = s.pwa;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.agenda} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip ok">
          <AppIcon name="refresh" />
          {t.synced}
        </span>
      </AppHead>
      <div className="card" style={{ marginBottom: u(10) }}>
        <h5>{t.visitsTitle}</h5>
        {t.visits.map(({ who, act, status }, i) => {
          const [time, tone] = VISITS[i];
          return (
            <div key={time} className="visit">
              <b>{time}</b>
              <span>
                <strong>{who}</strong> · {act}
              </span>
              <span className={`chip${tone ? ` ${tone}` : ""}`}>{status}</span>
            </div>
          );
        })}
      </div>
      <div className="g2">
        <div className="card">
          <h5>
            {t.scans.title} <span className="chip">{t.scans.camera}</span>
          </h5>
          <Row {...t.scans.prescription1} />
          <Row {...t.scans.prescription2} />
        </div>
        <div className="card">
          <h5>{t.webApp.title}</h5>
          <Row {...t.webApp.installedOn} />
          <Row {...t.webApp.backup} />
        </div>
      </div>
    </AppWin>
  );
}
