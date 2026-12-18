import type { NextRequest } from "next/server";
import { buildSearchIndex } from "@/lib/search/buildIndex";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";

/* ============================================================
   GET /api/search-index — index de recherche du site.
   Dynamique pour refléter les publications CMS sans délai (les
   données sous-jacentes sont déjà cachées par tag) ; le client
   ne le télécharge qu'à la première ouverture de la recherche.
   ============================================================ */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  /* ?lang=en : l'index des pages traduites (recherche depuis /en…). */
  const lang = request.nextUrl.searchParams.get("lang") ?? DEFAULT_LOCALE;
  const entries = await buildSearchIndex(isLocale(lang) ? lang : DEFAULT_LOCALE);
  return Response.json(
    { entries },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
