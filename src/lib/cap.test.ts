import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* `env()` et la sonde sont mis en cache au niveau du module : chaque test
   recharge donc le module avec ses propres variables. */
async function charger(vars: Record<string, string>) {
  vi.resetModules();
  for (const nom of ["CAP_URL", "CAP_SITE_KEY", "CAP_SECRET_KEY"]) vi.stubEnv(nom, vars[nom] ?? "");
  return import("./cap");
}

const CLES = { CAP_URL: "https://cap.test/", CAP_SITE_KEY: "site", CAP_SECRET_KEY: "secret" };
const reponse = (status: number, corps: unknown = {}) =>
  new Response(JSON.stringify(corps), { status });

describe("anti-robot Cap", () => {
  const appel = vi.fn<typeof fetch>();

  beforeEach(() => {
    appel.mockReset();
    vi.stubGlobal("fetch", appel);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("est désactivé tant qu'il manque une clé", async () => {
    const cap = await charger({ CAP_SITE_KEY: "site" });
    expect(cap.configCap()).toBeNull();
    expect(await cap.captchaValide("")).toBe(true);
    expect(appel).not.toHaveBeenCalled();
  });

  it("accepte un jeton reconnu et envoie le secret à la bonne adresse", async () => {
    const cap = await charger(CLES);
    appel.mockResolvedValue(reponse(200, { success: true }));
    expect(await cap.captchaValide("jeton")).toBe(true);
    const [url, init] = appel.mock.calls[0];
    expect(url).toBe("https://cap.test/site/siteverify");
    expect(JSON.parse(String(init?.body))).toEqual({ secret: "secret", response: "jeton" });
  });

  it.each([200, 403, 404])("refuse un jeton non reconnu (HTTP %i)", async (status) => {
    const cap = await charger(CLES);
    appel.mockResolvedValue(reponse(status, { success: false }));
    expect(await cap.captchaValide("faux")).toBe(false);
  });

  it("refuse l'absence de jeton quand Cap répond", async () => {
    const cap = await charger(CLES);
    appel.mockResolvedValue(reponse(200));
    expect(await cap.captchaValide("")).toBe(false);
  });

  it("laisse passer les demandes quand Cap est en panne", async () => {
    const cap = await charger(CLES);
    appel.mockRejectedValue(new Error("réseau"));
    expect(await cap.captchaValide("")).toBe(true);
    expect(await cap.captchaValide("jeton")).toBe(true);
    appel.mockResolvedValue(reponse(502));
    expect(await cap.captchaValide("jeton")).toBe(true);
  });
});
