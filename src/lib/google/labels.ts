/* ============================================================
   Libellés français des valeurs renvoyées par Google.
   GA4 et Search Console répondent en codes ou en anglais : on
   traduit ici, une fois, pour toutes les pages du back office.
   ============================================================ */

const regionNames = new Intl.DisplayNames(["fr"], { type: "region" });
const languageNames = new Intl.DisplayNames(["fr"], { type: "language" });

/* Search Console donne les pays en ISO 3166 alpha-3 minuscule (« fra ») ;
   Intl ne connaît que l'alpha-2. Table limitée aux pays d'où peut
   raisonnablement venir un visiteur d'un site français : un code absent
   s'affiche tel quel, en capitales, plutôt que mal traduit. */
const ALPHA3: Record<string, string> = {
  fra: "FR", bel: "BE", che: "CH", lux: "LU", mco: "MC", and: "AD", can: "CA",
  deu: "DE", aut: "AT", ita: "IT", esp: "ES", prt: "PT", gbr: "GB", irl: "IE",
  nld: "NL", dnk: "DK", swe: "SE", nor: "NO", fin: "FI", isl: "IS", pol: "PL",
  cze: "CZ", svk: "SK", hun: "HU", rou: "RO", bgr: "BG", grc: "GR", hrv: "HR",
  svn: "SI", srb: "RS", ukr: "UA", rus: "RU", tur: "TR", cyp: "CY", mlt: "MT",
  est: "EE", lva: "LV", ltu: "LT", usa: "US", mex: "MX", bra: "BR", arg: "AR",
  col: "CO", chl: "CL", per: "PE", hti: "HT", mar: "MA", dza: "DZ", tun: "TN",
  egy: "EG", sen: "SN", civ: "CI", cmr: "CM", mli: "ML", bfa: "BF", ner: "NE",
  gin: "GN", ben: "BJ", tgo: "TG", gab: "GA", cog: "CG", cod: "CD", mdg: "MG",
  mus: "MU", syc: "SC", com: "KM", dji: "DJ", reu: "RE", glp: "GP", mtq: "MQ",
  guf: "GF", myt: "YT", ncl: "NC", pyf: "PF", spm: "PM", wlf: "WF", sau: "SA",
  are: "AE", qat: "QA", kwt: "KW", lbn: "LB", isr: "IL", jor: "JO", irn: "IR",
  ind: "IN", pak: "PK", chn: "CN", hkg: "HK", twn: "TW", jpn: "JP", kor: "KR",
  sgp: "SG", tha: "TH", vnm: "VN", phl: "PH", idn: "ID", mys: "MY", aus: "AU",
  nzl: "NZ", zaf: "ZA", nga: "NG", ken: "KE", eth: "ET", gha: "GH",
};

/** Nom d'un pays à partir d'un code alpha-2 (GA4) ou alpha-3 (Search Console). */
export function countryName(code: string): string {
  if (!code || code === "(not set)" || code === "zzz") return "Non déterminé";
  const alpha2 = code.length === 3 ? ALPHA3[code.toLowerCase()] : code.toUpperCase();
  if (!alpha2) return code.toUpperCase();
  try {
    return regionNames.of(alpha2) ?? alpha2;
  } catch {
    return alpha2;
  }
}

/** Langue du navigateur (« fr-fr », « en-us ») en clair. */
export function languageName(code: string): string {
  if (!code || code === "(not set)") return "Non déterminée";
  const [lang, region] = code.split("-");
  try {
    const name = languageNames.of(lang) ?? lang;
    const pretty = name.charAt(0).toUpperCase() + name.slice(1);
    return region ? `${pretty} (${region.toUpperCase()})` : pretty;
  } catch {
    return code;
  }
}

const CHANNELS: Record<string, string> = {
  "Organic Search": "Recherche Google et autres moteurs",
  Direct: "Accès direct (adresse tapée, favori)",
  Referral: "Liens depuis d'autres sites",
  "Organic Social": "Réseaux sociaux",
  "Paid Search": "Annonces sur les moteurs",
  "Paid Social": "Publicités sur les réseaux sociaux",
  Email: "E-mails",
  Display: "Bannières publicitaires",
  "Organic Video": "Vidéos (YouTube…)",
  "Paid Video": "Publicités vidéo",
  "Cross-network": "Campagnes multi-réseaux",
  Affiliates: "Affiliation",
  "Organic Shopping": "Comparateurs",
  "Paid Other": "Autre publicité",
  SMS: "SMS",
  "Mobile Push Notifications": "Notifications",
  Unassigned: "Non attribué",
  "(other)": "Autres",
};

export function channelName(name: string): string {
  return CHANNELS[name] ?? name;
}

const DEVICES: Record<string, string> = {
  desktop: "Ordinateur",
  mobile: "Mobile",
  tablet: "Tablette",
  smart_tv: "Télévision",
};

export function deviceName(name: string): string {
  return DEVICES[name.toLowerCase()] ?? name;
}

export function visitorKind(value: string): string {
  if (value === "new") return "Nouveaux visiteurs";
  if (value === "returning") return "Visiteurs revenus";
  return "Non déterminé";
}

/** « google / organic » → « google · recherche naturelle ». */
export function sourceMediumName(value: string): string {
  const [source, medium] = value.split(" / ");
  const MEDIUMS: Record<string, string> = {
    organic: "recherche naturelle",
    referral: "lien",
    "(none)": "accès direct",
    cpc: "annonce",
    email: "e-mail",
    social: "réseau social",
    "(not set)": "non précisé",
  };
  if (source === "(direct)") return "Accès direct";
  return medium ? `${source} · ${MEDIUMS[medium] ?? medium}` : value;
}
