// Rendu PDF des documents juridiques via Edge sans fenêtre (protocole DevTools).
// Usage : node render.mjs <source.html> <sortie.pdf> "<titre en-tête>" "<texte pied de page>"
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [src, out, headTitle, footText] = process.argv.slice(2);
if (!src || !out || !headTitle || !footText) {
  console.error("usage: node render.mjs src.html out.pdf titre pied");
  process.exit(2);
}

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Montserrat Bold (sous-ensemble latin), gardé en mémoire et injecté en data URL.
async function montserratFace() {
  const css = await (
    await fetch("https://fonts.googleapis.com/css2?family=Montserrat:wght@700", {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
      },
    })
  ).text();
  const block = css.split("/* latin */")[1];
  const url = block && block.match(/url\((https:[^)]+\.woff2)\)/)?.[1];
  if (!url) throw new Error("Montserrat : sous-ensemble latin introuvable");
  const b64 = Buffer.from(await (await fetch(url)).arrayBuffer()).toString("base64");
  return `@font-face{font-family:Montserrat;font-weight:700;font-style:normal;src:url(data:font/woff2;base64,${b64}) format("woff2");}`;
}

const face = await montserratFace();
const srcAbs = resolve(src);
// Typographie française : espace insécable avant ; : ? ! » et après «
// (uniquement dans le corps, hors balises).
const raw = readFileSync(srcAbs, "utf8").replace("<!--FONT-->", `<style>${face}</style>`);
const [headPart, bodyPart] = raw.split("<body>");
const body = bodyPart
  .split(/(<[^>]+>)/)
  .map((chunk) =>
    chunk.startsWith("<") ? chunk : chunk.replace(/ ([;:?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0"),
  )
  .join("");
const html = `${headPart}<body>${body}`;
const tmpHtml = join(dirname(srcAbs), ".render-" + Date.now() + ".html");
writeFileSync(tmpHtml, html, "utf8");

const profile = mkdtempSync(join(tmpdir(), "edge-pdf-"));
const edge = spawn(
  EDGE,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

let ws;
try {
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = list.find((t) => t.type === "page");
    } catch {}
  }
  if (!page) throw new Error("Edge ne répond pas");

  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pending = new Map();
  const waiters = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
    } else if (msg.method) {
      for (const w of waiters) if (w.method === msg.method) w.res(msg.params);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const n = ++id;
      pending.set(n, { res, rej });
      ws.send(JSON.stringify({ id: n, method, params }));
    });
  const once = (method) => new Promise((res) => waiters.push({ method, res }));

  await send("Page.enable");
  const loaded = once("Page.loadEventFired");
  await send("Page.navigate", { url: pathToFileURL(tmpHtml).href });
  await loaded;
  const fontOk = await send("Runtime.evaluate", {
    expression: "document.fonts.ready.then(() => document.fonts.check('700 12px Montserrat'))",
    awaitPromise: true,
    returnByValue: true,
  });
  if (fontOk.result.value !== true) throw new Error("Montserrat non chargée");

  const base = "font-family:Cambria,serif;font-size:7.5pt;color:#6b7280;-webkit-print-color-adjust:exact;";
  const headerTemplate = `<style>${face}</style><div style="${base}width:100%;box-sizing:border-box;padding:11mm 24mm 0;text-align:right;"><b style="font-family:Montserrat;color:#1f3a8a;font-size:8.5pt;">MédicarePro</b>&nbsp; ·&nbsp; ${headTitle}</div>`;
  const footerTemplate = `<div style="${base}width:100%;box-sizing:border-box;padding:0 24mm 9mm;"><div style="border-top:0.6pt solid #e3e7ee;padding-top:2.5mm;display:flex;justify-content:space-between;"><span>${footText}</span><span>Page <span class="pageNumber"></span> / <span class="totalPages"></span></span></div></div>`;

  const pdf = await send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: true,
    headerTemplate,
    footerTemplate,
  });
  writeFileSync(resolve(out), Buffer.from(pdf.data, "base64"));
  console.log("PDF écrit :", resolve(out));
} finally {
  try { ws?.close(); } catch {}
  edge.kill();
  await sleep(500);
  rmSync(tmpHtml, { force: true });
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
