import type { CSSProperties } from "react";
import { getScreens } from "@/i18n/server";
import { fmt } from "@/i18n/ui";
import { AppHead, AppIcon, AppSide, AppWin, FootSole, Row, u } from "./core";

/* ============================================================
   Écrans du quotidien du cabinet : agenda, bilan du pied
   diabétique, orthèses plantaires, facturation, compte-rendu
   assisté par IA, comptabilité.
   Textes : src/i18n/messages/<langue>/screens.json.
   ============================================================ */

/* Placement des rendez-vous ; titres et patients dans screens.json
   (agenda.week), au même rang. */
type Ev = { kind: "soin" | "bilan" | "orth" | "dom"; top: number; h: number };

const WEEK: Ev[][] = [
  [
    { kind: "soin", top: 2, h: 37 },
    { kind: "bilan", top: 54, h: 50 },
    { kind: "soin", top: 117, h: 26 },
    { kind: "orth", top: 158, h: 37 },
  ],
  [{ kind: "dom", top: 28, h: 180 }],
  [
    { kind: "bilan", top: 54, h: 37 },
    { kind: "soin", top: 106, h: 24 },
    { kind: "soin", top: 132, h: 24 },
    { kind: "orth", top: 171, h: 37 },
  ],
  [
    { kind: "soin", top: 2, h: 24 },
    { kind: "bilan", top: 41, h: 37 },
    { kind: "bilan", top: 106, h: 50 },
    { kind: "soin", top: 184, h: 24 },
  ],
  [
    { kind: "soin", top: 28, h: 37 },
    { kind: "orth", top: 80, h: 50 },
    { kind: "dom", top: 158, h: 50 },
  ],
];

export function AgendaScreen() {
  const s = getScreens();
  const t = s.agenda;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.agenda} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="mbtn alt">{t.weekView}</span>
        <span className="mbtn">
          <AppIcon name="plus" />
          {t.newAppointment}
        </span>
      </AppHead>
      <div className="cal">
        <div className="cal-h" />
        {t.days.map(({ name: d, num: n }) => (
          <div key={d} className="cal-h">
            {d}
            <b>{n}</b>
          </div>
        ))}
        <div className="cal-t">
          {["08:00", "09:00", "10:00", "11:00", "12:00"].map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        {WEEK.map((day, i) => (
          <div key={i} className="cal-d" style={{ "--i": i } as CSSProperties}>
            {day.map((ev, j) => {
              const txt = t.week[i][j];
              return (
                <div
                  key={ev.top + txt.title}
                  className={`ev ${ev.kind}`}
                  style={{ top: u(ev.top), height: u(ev.h) }}
                >
                  <b>{txt.title}</b>
                  {txt.who}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="cal-legend">
        <span>
          <i style={{ background: "#EDF4FE", border: "1px solid #8DB6F5" }} />
          {t.legend.care}
        </span>
        <span>
          <i style={{ background: "#DDEAFD", border: "1px solid #2B6FD6" }} />
          {t.legend.bilans}
        </span>
        <span>
          <i style={{ background: "#133F86" }} />
          {t.legend.orthoses}
        </span>
        <span>
          <i style={{ background: "#E9EEF5", border: "1px solid #8593A8" }} />
          {t.legend.home}
        </span>
        <span style={{ marginLeft: "auto" }}>
          <AppIcon name="check" style={{ width: u(13), height: u(13), color: "#1F8A5B" }} />
          {t.legend.reminders}
        </span>
      </div>
    </AppWin>
  );
}

function Site({ x, y, state }: { x: number; y: number; state?: "ko" }) {
  return (
    <g className={`site${state ? ` ${state}` : ""}`}>
      <circle className="halo" cx={x} cy={y} r="12" />
      <circle className="dot" cx={x} cy={y} r="6.5" />
    </g>
  );
}

export function BilanScreen() {
  const s = getScreens();
  const t = s.bilan;
  return (
    <AppWin
      url={t.url}
      side={<AppSide on={s.side.items.bilans} />}
    >
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip ok">
          <AppIcon name="check" />
          {t.saved}
        </span>
        <span className="mbtn alt">{t.compare}</span>
      </AppHead>
      <div className="bil-grid">
        <div className="card">
          <h5>
            {t.monofilament} <span className="chip grey">{t.sitesPerFoot}</span>
          </h5>
          <svg className="feet" viewBox="0 0 300 312">
            <g transform="translate(24,4)">
              <FootSole />
              <Site x={88} y={30} />
              <Site x={93} y={88} />
              <Site x={27} y={94} />
            </g>
            <g transform="translate(276,4) scale(-1,1)">
              <FootSole />
              <Site x={88} y={30} />
              <Site x={93} y={88} />
              <Site x={27} y={94} state="ko" />
            </g>
            <text className="lbl" x="86" y="309" textAnchor="middle">
              {t.leftScore}
            </text>
            <text className="lbl" x="214" y="309" textAnchor="middle">
              {t.rightScore}
            </text>
          </svg>
          <div className="legend">
            <span>
              <i />
              {t.perceived}
            </span>
            <span>
              <i className="k" />
              {t.notPerceived}
            </span>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <h5>{t.vascular.title}</h5>
            <Row {...t.vascular.ipsLeft} />
            <Row {...t.vascular.ipsRight} />
            <Row {...t.vascular.pedalPulses} />
          </div>
          <div className="card">
            <h5>{t.footExam.title}</h5>
            <Row {...t.footExam.deformity} />
            <Row {...t.footExam.ulcerHistory} />
          </div>
          <div className="card grade">
            <h5>
              {t.grade.title} <span className="chip">{t.grade.auto}</span>
            </h5>
            <div className="grade-v">
              <b>{t.grade.value}</b>
              <span>{t.grade.desc}</span>
            </div>
            <div className="scale4">
              <i />
              <i className="on" />
              <i />
              <i />
            </div>
            <div className="scale4-l">
              <span>0</span>
              <span>1</span>
              <span>2</span>
              <span>3</span>
            </div>
          </div>
        </div>
      </div>
    </AppWin>
  );
}

export function OrthoScreen() {
  const s = getScreens();
  const t = s.ortho;
  const steps = s.common.steps;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.orthoses} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip">{t.delivery}</span>
      </AppHead>
      <div className="bil-grid">
        <div className="card">
          <h5>
            {t.elements} <span className="chip grey">{t.leftFoot}</span>
          </h5>
          <svg className="insole" viewBox="0 0 280 300" style={{ width: "100%", height: "auto", display: "block" }}>
            <g transform="translate(80,4)">
              <path
                className="sole"
                d="M62 282C37 282 29 257 31 232C33 202 27 176 21 146C15 118 12 90 16 64C20 36 40 14 64 12C90 10 106 32 107 70C108 100 97 124 89 146C83 164 85 188 89 210C93 238 91 282 62 282Z"
              />
              <ellipse className="el" cx="61" cy="250" rx="21" ry="24" />
              <path className="el" d="M24 102C45 95 82 95 104 102L103 114C82 107 45 107 25 114Z" />
              <path className="el2" d="M72 222C84 223 89 238 89 252C88 266 80 273 72 274Z" />
            </g>
            <path className="ln" d="M184 107H206" pathLength={1} />
            <text x="210" y="104">{t.brc}</text>
            <text x="210" y="116">{t.brcSize}</text>
            <path className="ln" d="M169 246H206" pathLength={1} />
            <text x="210" y="243">{t.wedge}</text>
            <text x="210" y="255">{t.wedgeSize}</text>
            <path className="ln" d="M120 262H70" pathLength={1} />
            <text x="66" y="259" textAnchor="end">
              {t.heelPad}
            </text>
            <text x="66" y="271" textAnchor="end">
              {t.heelPadMaterial}
            </text>
          </svg>
        </div>
        <div className="stack">
          <div className="card">
            <h5>{t.traceability.title}</h5>
            <Row {...t.traceability.base} />
            <Row {...t.traceability.cover} />
            <Row {...t.traceability.lot} />
          </div>
          <div className="card">
            <h5>{t.followUpTitle}</h5>
            <div className="steps">
              <div className="d">{steps.impression}</div>
              <div className="d">{steps.manufacturing}</div>
              <div className="c">{steps.delivery}</div>
              <div>{steps.check}</div>
            </div>
          </div>
          <div className="card">
            <h5>{t.portal.title}</h5>
            <Row {...t.portal.visible} />
          </div>
        </div>
      </div>
    </AppWin>
  );
}

/* Ton de la pastille de statut de chaque facture (screens.json, invoice.rows). */
const INVOICE_TONES = ["", "ok", "ok", "warn", "ok"];

export function InvoiceScreen() {
  const s = getScreens();
  const t = s.invoice;
  const [toastBefore, toastAfter] = t.toast.split("{number}");
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.billing} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="mbtn alt">{t.export}</span>
      </AppHead>
      <div className="toast">
        <AppIcon name="check" />
        <span>
          {toastBefore}<b>{t.toastNumber}</b>{toastAfter}
        </span>
      </div>
      <div className="g3" style={{ marginBottom: u(12) }}>
        <div className="kpi">
          <small>{t.kpis.collected.label}</small>
          <b>{t.kpis.collected.value}</b>
        </div>
        <div className="kpi">
          <small>{t.kpis.pending.label}</small>
          <b>{t.kpis.pending.value}</b>
        </div>
        <div className="kpi">
          <small>{t.kpis.issued.label}</small>
          <b>{t.kpis.issued.value}</b>
        </div>
      </div>
      <table className="tbl">
        <thead>
          <tr>
            <th>{t.columns.number}</th>
            <th>{t.columns.patient}</th>
            <th>{t.columns.act}</th>
            <th>{t.columns.amount}</th>
            <th>{t.columns.status}</th>
          </tr>
        </thead>
        <tbody>
          {t.rows.map(({ number: n, patient: who, act, amount, status }, i) => {
            const tone = INVOICE_TONES[i];
            return (
              <tr key={n} className={i === 0 ? "new" : undefined}>
                <td className="n">{n}</td>
                <td>{who}</td>
                <td>{act}</td>
                <td className="n">{amount}</td>
                <td>
                  <span className={`chip${tone ? ` ${tone}` : ""}`}>{status}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </AppWin>
  );
}

export function AiScreen() {
  const s = getScreens();
  const t = s.ai;
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.patients} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="chip warn">
          <AppIcon name="spark" />
          {t.draft}
        </span>
      </AppHead>
      <div className="bil-grid" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1.25fr)" }}>
        <div className="dict">
          <div className="dict-h">
            <span className="rec" />
            {t.dictatedTitle}
          </div>
          {t.dictation}
        </div>
        <div className="card cr">
          <h6>{t.reasonTitle}</h6>
          <p>{t.reason}</p>
          <h6>{t.examTitle}</h6>
          <p>{t.exam}</p>
          <h6>{t.planTitle}</h6>
          <p>
            {t.plan}
            <span className="caret" />
          </p>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: u(6), marginTop: u(12) }}>
        <span className="mbtn alt">{t.edit}</span>
        <span className="mbtn">
          <AppIcon name="check" />
          {t.validate}
        </span>
      </div>
    </AppWin>
  );
}

/* Histogramme recettes / dépenses (milliers d'euros), janvier à septembre. */
const REC = [4.4, 4.7, 5.1, 4.8, 5.0, 4.6, 3.8, 3.3, 5.58];
const DEP = [1.5, 1.3, 1.4, 1.6, 1.4, 1.3, 1.5, 1.2, 1.74];

function MonthChart() {
  const s = getScreens();
  const x0 = 36;
  const x1 = 412;
  const y0 = 140;
  const top = 14;
  const sy = (y0 - top) / 6;
  const gw = (x1 - x0) / 9;
  return (
    <svg className="chart" viewBox="0 0 420 166" style={{ width: "100%", height: "auto", display: "block" }}>
      {[0, 2, 4, 6].map((val) => {
        const y = y0 - val * sy;
        return (
          <g key={val}>
            <line className="gl" x1={x0} x2={x1} y1={y} y2={y} />
            <text x={x0 - 6} y={y + 3.5} textAnchor="end">
              {val ? fmt(s.accounting.chartTick, { n: String(val) }) : "0"}
            </text>
          </g>
        );
      })}
      {REC.map((r, i) => {
        const gx = x0 + i * gw + gw / 2;
        return (
          <g key={i} style={{ "--i": i } as CSSProperties}>
            <rect className="b1" x={gx - 14} y={y0 - r * sy} width="13" height={r * sy} rx="2.5" />
            <rect className="b2" x={gx + 1} y={y0 - DEP[i] * sy} width="13" height={DEP[i] * sy} rx="2.5" />
            <text x={gx} y={y0 + 16} textAnchor="middle">
              {s.common.monthInitials[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function AccountingScreen() {
  const s = getScreens();
  const t = s.accounting;
  const legend = (color: string) => ({
    display: "inline-block",
    width: u(9),
    height: u(9),
    borderRadius: u(2),
    background: color,
    marginRight: u(5),
  });
  return (
    <AppWin url={t.url} side={<AppSide on={s.side.items.accounting} />}>
      <AppHead title={t.title} sub={t.sub}>
        <span className="mbtn alt">{t.ledger}</span>
        <span className="mbtn">{t.fecExport}</span>
      </AppHead>
      <div className="g3" style={{ marginBottom: u(12) }}>
        <div className="kpi">
          <small>{t.kpis.income.label}</small>
          <b>{t.kpis.income.value}</b>
        </div>
        <div className="kpi">
          <small>{t.kpis.expenses.label}</small>
          <b>{t.kpis.expenses.value}</b>
        </div>
        <div className="kpi">
          <small>{t.kpis.result.label}</small>
          <b>{t.kpis.result.value}</b>
        </div>
      </div>
      <div className="card">
        <h5>
          {t.chartTitle}
          <span style={{ display: "flex", gap: u(10), textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>
            <span>
              <i style={legend("#2B6FD6")} />
              {t.legendIncome}
            </span>
            <span>
              <i style={legend("#BCD3F5")} />
              {t.legendExpenses}
            </span>
          </span>
        </h5>
        <MonthChart />
      </div>
      <div className="card" style={{ marginTop: u(10) }}>
        <h5>
          {t.entriesTitle} <span className="chip">{t.autoMapping}</span>
        </h5>
        <Row {...t.entries.services} />
        <Row {...t.entries.supplies} />
      </div>
    </AppWin>
  );
}
