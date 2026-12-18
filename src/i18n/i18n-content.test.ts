import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FOREIGN_LOCALES } from "./config";
import { SectionContentSchema } from "@/lib/cms/sections.schema";

/* ============================================================
   Les traductions gardent exactement la forme du français :
   mêmes clés, mêmes longueurs de listes, mêmes liens, icônes,
   nombres et booléens, mêmes variables {x} et marques **…**.
   Seul le texte change. Source : messages/fr/*.json (le contenu
   français en ligne au moment de la traduction).
   ============================================================ */

const DIR = path.join(__dirname, "messages");
const read = (locale: string, file: string) =>
  JSON.parse(readFileSync(path.join(DIR, locale, file), "utf8")) as unknown;

/** Clés dont la valeur texte n'est pas du texte à traduire. */
const FIXED_KEYS = new Set([
  "type",
  "key",
  "href",
  "teaserHref",
  "url",
  "icon",
  "mockup",
  "path",
  "mediaId",
  "collection",
  "planKey",
  "accent",
  "tone",
  "tones",
  "variant",
  "imagePos",
  "highlight",
  "level",
  "target",
  "rel",
  "class",
]);
const LINK_LIKE = /^(\/|#|https?:|app:|mailto:|tel:)/;
/** Clés de texte dont la valeur peut ressembler à un lien. */
const TEXT_KEYS = new Set(["priceNote"]);
const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
const count = (s: string, mark: string) => s.split(mark).length - 1;

function compare(fr: unknown, tr: unknown, at: string, key: string, errors: string[]) {
  if (Array.isArray(fr)) {
    if (!Array.isArray(tr)) return void errors.push(`${at} : liste attendue`);
    if (tr.length !== fr.length) errors.push(`${at} : ${tr.length} éléments au lieu de ${fr.length}`);
    fr.forEach((v, i) => compare(v, tr[i], `${at}[${i}]`, key, errors));
    return;
  }
  if (fr && typeof fr === "object") {
    if (!tr || typeof tr !== "object" || Array.isArray(tr)) return void errors.push(`${at} : objet attendu`);
    const a = Object.keys(fr).sort().join(",");
    const b = Object.keys(tr).sort().join(",");
    if (a !== b) errors.push(`${at} : clés [${b}] au lieu de [${a}]`);
    for (const k of Object.keys(fr)) {
      compare((fr as Record<string, unknown>)[k], (tr as Record<string, unknown>)[k], `${at}.${k}`, k, errors);
    }
    return;
  }
  if (typeof fr === "string") {
    if (typeof tr !== "string") return void errors.push(`${at} : texte attendu`);
    /* « /mois » (priceNote) commence par « / » mais c'est du texte. */
    if (FIXED_KEYS.has(key) || (LINK_LIKE.test(fr) && !TEXT_KEYS.has(key))) {
      if (tr !== fr) errors.push(`${at} : « ${tr} » au lieu de « ${fr} » (valeur fixe)`);
      return;
    }
    if (fr.trim() !== "" && tr.trim() === "") errors.push(`${at} : texte vide`);
    if (vars(fr) !== vars(tr)) errors.push(`${at} : variables ${vars(tr) || "aucune"} au lieu de ${vars(fr)}`);
    if (count(tr, "**") % 2 !== 0) errors.push(`${at} : marque ** non refermée`);
    if (count(fr, "**") > 0 && count(tr, "**") === 0) errors.push(`${at} : mise en valeur ** perdue`);
    if (count(fr, "~~") !== count(tr, "~~")) errors.push(`${at} : marque ~~ (prix barré) modifiée`);
    if (/ — /.test(tr) && !/ — /.test(fr)) errors.push(`${at} : tiret cadratin ajouté`);
    /* Un morceau de texte suivi d'un lien garde son espace (« voir les » + lien).
     *  Sauf les suffixes des compteurs : « 17 % » en français, « 17% » en anglais. */
    if (key === "suffix" || key === "prefix") return;
    if (/^\s/.test(fr) !== /^\s/.test(tr)) errors.push(`${at} : espace de début perdu ou ajouté`);
    /* « L' » + lien s'élide en français ; « The » + lien demande une espace. */
    if (/\s$/.test(fr) !== /\s$/.test(tr) && !/['’]$/.test(fr)) errors.push(`${at} : espace de fin perdu ou ajouté`);
    return;
  }
  if (tr !== fr) errors.push(`${at} : ${JSON.stringify(tr)} au lieu de ${JSON.stringify(fr)}`);
}

describe.each(FOREIGN_LOCALES)("traduction %s", (locale) => {
  for (const file of ["content.json", "ui.json", "screens.json"]) {
    it(`${file} garde la forme du français`, () => {
      const errors: string[] = [];
      compare(read("fr", file), read(locale, file), file, "", errors);
      expect(errors).toEqual([]);
    });
  }

  it("les sections traduites valident le schéma du CMS", () => {
    const content = read(locale, "content.json") as {
      pages: Record<string, { sections: { key: string; content: unknown }[] }>;
    };
    const errors: string[] = [];
    for (const [slug, page] of Object.entries(content.pages)) {
      for (const section of page.sections) {
        const parsed = SectionContentSchema.safeParse(section.content);
        if (!parsed.success) errors.push(`${slug}#${section.key} : ${parsed.error.issues[0]?.message}`);
      }
    }
    expect(errors).toEqual([]);
  });
});
