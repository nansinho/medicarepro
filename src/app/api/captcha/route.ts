import { type NextRequest } from "next/server";
import { capJoignable, configCap } from "@/lib/cap";

/* ============================================================
   GET /api/captcha : dit au navigateur où résoudre l'anti-robot.
   Lu à l'exécution : poser les clés Cap dans Coolify puis redémarrer
   suffit, sans reconstruire. Ne renvoie que l'adresse publique du
   widget, jamais le secret.
   ?sonde=1 : le widget n'a pas pu tourner dans ce navigateur ; est-ce
   une panne générale (le formulaire s'en passe) ou un blocage local ?
   ============================================================ */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const config = configCap();
  const sonde = config !== null && request.nextUrl.searchParams.get("sonde") === "1";
  return Response.json(
    {
      endpoint: config?.endpoint ?? null,
      ...(sonde ? { enPanne: !(await capJoignable()) } : {}),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
