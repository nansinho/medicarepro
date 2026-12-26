import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/* ============================================================
   Conservation des demandes de démo (table contact_requests).

   Supprimées 3 ans après le dernier contact, durée recommandée par
   la CNIL pour les prospects. Le « dernier contact » est updated_at :
   posé à la réception, puis avancé à chaque suivi de la demande.
   Les notes internes liées partent avec elle (ON DELETE CASCADE).

   Cette durée est annoncée dans la politique de confidentialité
   (article 6) : ne pas changer l'une sans l'autre.
   ============================================================ */

export const CONSERVATION_DEMANDES_ANNEES = 3;

/** Date avant laquelle une demande sans nouveau contact est supprimée. */
export function seuilConservation(maintenant: Date): Date {
  const seuil = new Date(maintenant);
  seuil.setUTCFullYear(seuil.getUTCFullYear() - CONSERVATION_DEMANDES_ANNEES);
  return seuil;
}

/** Supprime les demandes périmées et renvoie leur nombre. */
export async function purgerDemandesContact(
  supabase: SupabaseClient,
  maintenant = new Date(),
): Promise<number> {
  const { count, error } = await supabase
    .from("contact_requests")
    .delete({ count: "exact" })
    .lt("updated_at", seuilConservation(maintenant).toISOString());
  if (error) throw new Error(`purge contact_requests : ${error.message}`);
  return count ?? 0;
}
