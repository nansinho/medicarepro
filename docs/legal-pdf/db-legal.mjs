// Lecture (par défaut) ou mise à jour (--write) des sections des pages
// /cookies et /confidentialite et de leur fiche SEO dans la base en ligne,
// pour les aligner sur fr/content.json (source de vérité v2.2).
// Usage : node db-legal.mjs <racine du projet> [--write]
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
const WRITE = process.argv.includes("--write");

const env = Object.fromEntries(
  readFileSync(join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^["']|["']$/g, "")];
    }),
);
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) throw new Error("variables Supabase absentes de .env.local");
const H = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };

async function rest(path, init = {}) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`${r.status} ${path} : ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

const fr = JSON.parse(readFileSync(join(root, "src/i18n/messages/fr/content.json"), "utf8"));

for (const slug of ["/cookies", "/confidentialite"]) {
  const [page] = await rest(`pages?slug=eq.${encodeURIComponent(slug)}&select=id,slug,title,status,published_at`);
  if (!page) { console.log(slug, ": page absente en base"); continue; }
  const sections = await rest(`page_sections?page_id=eq.${page.id}&select=id,section_key,position,type,content&order=position`);
  console.log(`\n${slug} (statut : ${page.status ?? "?"}, publiée le ${page.published_at ?? "-"}) : ${sections.length} section(s)`);
  for (const s of sections) {
    const target = fr.pages[slug].sections.find((x) => x.key === s.section_key)?.content;
    const text = JSON.stringify(s.content);
    const v21 = /2\.1|Juillet 2026|juillet 2026/.test(text);
    const flag = /cookies techniques uniquement|exclusivement des cookies|absence de transfert/.test(text);
    // Égalité de fond : on ignore la clé de version de schéma « _v ».
    const { _v, ...rest_ } = s.content;
    const same = target ? JSON.stringify(rest_) === JSON.stringify(target) : null;
    console.log(`  - ${s.section_key} (${s.type}) : mentions v2.1=${v21}, ancienne promesse=${flag}, identique à la v2.2=${same}`);
    if (WRITE && target && !same) {
      await rest(`page_sections?id=eq.${s.id}`, {
        method: "PATCH",
        headers: { prefer: "return=minimal" },
        body: JSON.stringify({ content: { ...target, ...(_v !== undefined ? { _v } : {}) } }),
      });
      console.log("    -> mise à jour");
    }
  }
}

// Fiche SEO de /cookies.
const seoRows = await rest(`seo_meta?path=eq.${encodeURIComponent("/cookies")}&select=id,path,description`).catch((e) => {
  console.log("seo_meta : ", e.message.slice(0, 120));
  return [];
});
for (const row of seoRows) {
  const want = fr.seo["/cookies"].description;
  console.log(`\nSEO /cookies : identique à la v2.2=${row.description === want}`);
  if (WRITE && row.description !== want) {
    await rest(`seo_meta?id=eq.${row.id}`, {
      method: "PATCH",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({ description: want }),
    });
    console.log("  -> mise à jour");
  }
}
