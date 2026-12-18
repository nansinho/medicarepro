import { createVerify, generateKeyPairSync } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { signServiceJwt } from "./auth";
import { flatten, viewsByLocale } from "./analyticsData";
import { countryName, languageName, sourceMediumName } from "./labels";
import { daysOf, delta, parsePeriod, periodFor, shiftDay } from "./period";
import { opportunities, type GscRow } from "./searchConsole";
import { niceCeil } from "@/components/admin/insights/DailyBars";

describe("périodes", () => {
  it("accepte 7, 28 et 90 jours, sinon 28", () => {
    expect(parsePeriod("7")).toBe(7);
    expect(parsePeriod(["90"])).toBe(90);
    expect(parsePeriod("30")).toBe(28);
    expect(parsePeriod(undefined)).toBe(28);
  });

  it("finit hier (heure de Paris) et compare aux jours juste avant", () => {
    /* 18/12/2026 à 00:30 à Paris = 17/12 à 23:30 UTC : « hier » est le 17. */
    const p = periodFor(7, new Date("2026-12-17T23:30:00Z"));
    expect(p.current).toEqual({ startDate: "2026-12-11", endDate: "2026-12-17" });
    expect(p.previous).toEqual({ startDate: "2026-12-04", endDate: "2026-12-10" });
    expect(daysOf(p.current)).toHaveLength(7);
  });

  it("traverse les fins de mois et d'année", () => {
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("ne calcule pas de variation sans base", () => {
    expect(delta(10, 0)).toBeNull();
    expect(delta(15, 10)).toBeCloseTo(0.5);
  });
});

describe("jeton du compte de service", () => {
  it("produit un JWT RS256 vérifiable avec la clé publique", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwt = signServiceJwt(
      { client_email: "lecteur@projet.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString() },
      "https://www.googleapis.com/auth/webmasters.readonly",
      "https://oauth2.googleapis.com/token",
      1_800_000_000,
    );
    const [h, c, sig] = jwt.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({ alg: "RS256", typ: "JWT" });
    const claims = JSON.parse(Buffer.from(c, "base64url").toString());
    expect(claims).toMatchObject({
      iss: "lecteur@projet.iam.gserviceaccount.com",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1_800_000_000,
      exp: 1_800_003_600,
    });
    const verify = createVerify("RSA-SHA256");
    verify.update(`${h}.${c}`);
    expect(verify.verify(publicKey, Buffer.from(sig, "base64url"))).toBe(true);
  });
});

describe("Search Console", () => {
  const row = (q: string, position: number, impressions: number): GscRow => ({
    keys: [q],
    clicks: 0,
    impressions,
    ctr: 0,
    position,
  });

  it("garde les requêtes entre la 5e et la 20e place, par demande réelle", () => {
    const out = opportunities([
      row("logiciel podologue", 2, 900), // déjà en tête : pas une opportunité
      row("logiciel podologie", 7.2, 300),
      row("logiciel cabinet podologue", 12, 800),
      row("semelles orthopédiques logiciel", 35, 2000), // trop loin
      row("bilan podologique logiciel", 9, 3), // trop peu vue
    ]);
    expect(out.map((r) => r.keys[0])).toEqual(["logiciel cabinet podologue", "logiciel podologie"]);
  });
});

describe("Google Analytics", () => {
  it("aplatit une réponse runReport en lignes nommées", () => {
    const rows = flatten({
      dimensionHeaders: [{ name: "country" }, { name: "dateRange" }],
      metricHeaders: [{ name: "activeUsers" }, { name: "engagementRate" }],
      rows: [{ dimensionValues: [{ value: "FR" }, { value: "date_range_0" }], metricValues: [{ value: "42" }, { value: "0.61" }] }],
    });
    expect(rows).toEqual([{ dims: { country: "FR", dateRange: "date_range_0" }, m: { activeUsers: 42, engagementRate: 0.61 } }]);
    expect(flatten({})).toEqual([]);
  });

  it("répartit les pages vues par version linguistique", () => {
    const page = (pagePath: string, screenPageViews: number) => ({ dims: { pagePath }, m: { screenPageViews } });
    const out = viewsByLocale([page("/", 10), page("/tarifs", 5), page("/en", 3), page("/en/tarifs", 2), page("/ar/contact", 1), page("/english-blog", 4)]);
    expect(out.get("fr")).toBe(19);
    expect(out.get("en")).toBe(5);
    expect(out.get("ar")).toBe(1);
  });
});

describe("libellés", () => {
  it("nomme les pays en français, en alpha-2 comme en alpha-3", () => {
    expect(countryName("FR")).toBe("France");
    expect(countryName("bel")).toBe("Belgique");
    expect(countryName("zzz")).toBe("Non déterminé");
    expect(countryName("xyz")).toBe("XYZ");
  });

  it("nomme les langues et les sources", () => {
    expect(languageName("fr-fr")).toBe("Français (FR)");
    expect(sourceMediumName("google / organic")).toBe("google · recherche naturelle");
    expect(sourceMediumName("(direct) / (none)")).toBe("Accès direct");
  });
});

describe("axe des graphiques", () => {
  it("arrondit le plafond à une valeur ronde", () => {
    expect(niceCeil(0)).toBe(1);
    expect(niceCeil(7)).toBe(10);
    expect(niceCeil(13)).toBe(20);
    expect(niceCeil(230)).toBe(250);
    expect(niceCeil(400)).toBe(500);
  });
});
