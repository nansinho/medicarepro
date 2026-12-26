import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { purgerDemandesContact, seuilConservation } from "./retention";

const MAINTENANT = new Date("2029-12-26T03:00:00.000Z");

/* Vrai client Supabase, réseau simulé : on contrôle la requête réellement
   envoyée, car un filtre oublié viderait toute la table. */
function client(reponse: () => Response) {
  const appel = vi.fn<typeof fetch>(async () => reponse());
  const supabase = createClient("http://base.test", "cle", { global: { fetch: appel } });
  return { appel, supabase };
}

describe("conservation des demandes de démo", () => {
  it("fixe le seuil à 3 ans", () => {
    expect(seuilConservation(MAINTENANT).toISOString()).toBe("2026-12-26T03:00:00.000Z");
  });

  it("ne supprime que les demandes sans contact depuis 3 ans", async () => {
    const { appel, supabase } = client(
      () => new Response(null, { status: 204, headers: { "content-range": "*/2" } }),
    );
    expect(await purgerDemandesContact(supabase, MAINTENANT)).toBe(2);
    expect(appel).toHaveBeenCalledTimes(1);
    const [url, init] = appel.mock.calls[0];
    const cible = new URL(String(url));
    expect(init?.method).toBe("DELETE");
    expect(cible.pathname).toBe("/rest/v1/contact_requests");
    expect([...cible.searchParams]).toEqual([["updated_at", "lt.2026-12-26T03:00:00.000Z"]]);
  });

  it("signale un échec de la base au lieu de le taire", async () => {
    const { supabase } = client(
      () => new Response(JSON.stringify({ message: "refus" }), { status: 400 }),
    );
    await expect(purgerDemandesContact(supabase, MAINTENANT)).rejects.toThrow(/refus/);
  });
});
