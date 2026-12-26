"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle } from "@/components/icons";
import { useUi } from "@/i18n/client";
import f from "./form.module.css";

/* ============================================================
   Case « Je ne suis pas un robot » (Cap, voir src/lib/cap.ts).

   Le widget et son moteur de calcul ne se chargent qu'à la première
   interaction avec le formulaire : une simple visite de la page ne
   télécharge rien. Le moteur est servi par notre domaine (public/cap),
   pas par le CDN jsDelivr prévu par défaut.

   Un jeton ne sert qu'une fois : après un envoi raté, le formulaire
   remonte ce composant (prop `key`) pour repartir d'une case neuve.
   ============================================================ */

/* eslint-disable @typescript-eslint/no-namespace */
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "cap-widget": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}
/* eslint-enable @typescript-eslint/no-namespace */

/**
 * `requis` : la case reste à cocher. `ok` : jeton prêt. `dispense` : Cap est
 * désactivé ou en panne générale, on peut envoyer sans (le serveur revérifie).
 */
export type EtatCaptcha =
  | { statut: "requis" }
  | { statut: "ok"; jeton: string }
  | { statut: "dispense" };

type ElementCap = HTMLElement & { solve?: () => Promise<unknown> };

/** Erreurs où le calcul n'a pas pu avoir lieu : panne de Cap ou blocage local. */
const CODES_INJOIGNABLE = new Set([
  "network_error",
  "challenge_parse_error",
  "solve_failed",
  "wasm_load_failed",
  "worker_spawn_failed",
]);
/**
 * Page restée ouverte longtemps : le calcul préparé d'avance a expiré, et le
 * widget le resoumet en boucle. Seul un élément neuf repart correctement.
 */
const CODE_PERIME = "invalid_solution";
const FENETRE_RELANCE_MS = 15_000;
const INTERACTIONS = ["pointerenter", "pointerdown", "focusin", "touchstart"] as const;

async function lireConfig(sonde = false): Promise<{ endpoint: string | null; enPanne?: boolean }> {
  const res = await fetch(`/api/captcha${sonde ? "?sonde=1" : ""}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Le paquet touche `customElements` à l'import : jamais pendant le rendu serveur. */
function chargerWidget(): Promise<unknown> {
  window.CAP_CUSTOM_WASM_URL = "/cap/cap-0.0.8.wasm";
  window.CAP_CUSTOM_HASHWX_URL = "/cap/hashwx-0.0.8.wasm";
  window.CAP_PAKO_URL = "/cap/pako_inflate-2.1.0.min.js";
  return import("cap-widget");
}

export default function Captcha({ onEtat }: { onEtat: (etat: EtatCaptcha) => void }) {
  const t = useUi().form.captcha;
  const attenteRef = useRef<HTMLButtonElement | null>(null);
  const [widget, setWidget] = useState<ElementCap | null>(null);
  const [arme, setArme] = useState(false);
  const [clique, setClique] = useState(false);
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const [dispense, setDispense] = useState(false);
  const [bloque, setBloque] = useState(false);
  const [resolu, setResolu] = useState(false);
  /* L'incrémenter remonte le <cap-widget> dans un état vierge. */
  const [generation, setGeneration] = useState(0);
  const lancerRef = useRef(false);
  const derniereRelanceRef = useRef(0);

  const onEtatRef = useRef(onEtat);
  useEffect(() => {
    onEtatRef.current = onEtat;
  }, [onEtat]);

  const dispenser = useCallback(() => {
    setDispense(true);
    onEtatRef.current({ statut: "dispense" });
  }, []);

  /** Le widget n'a pas pu tourner : le serveur dit si c'est général ou local. */
  const traiterEchec = useCallback(async () => {
    const enPanne = await lireConfig(true).then(
      (c) => c.endpoint === null || c.enPanne === true,
      () => false,
    );
    if (enPanne) dispenser();
    else setBloque(true);
  }, [dispenser]);

  useEffect(() => {
    const form = attenteRef.current?.closest("form");
    if (!form) return;
    const armer = () => setArme(true);
    for (const type of INTERACTIONS) form.addEventListener(type, armer, { once: true, passive: true });
    return () => {
      for (const type of INTERACTIONS) form.removeEventListener(type, armer);
    };
  }, []);

  useEffect(() => {
    if (!arme) return;
    let annule = false;
    (async () => {
      try {
        const config = await lireConfig();
        if (annule) return;
        if (!config.endpoint) return dispenser();
        await chargerWidget();
        if (!annule) setEndpoint(config.endpoint);
      } catch (err) {
        console.error("[captcha] chargement impossible :", err);
        if (!annule) await traiterEchec();
      }
    })();
    return () => {
      annule = true;
    };
  }, [arme, dispenser, traiterEchec]);

  useEffect(() => {
    if (!widget) return;

    const surResolution = (e: Event) => {
      const jeton = (e as CustomEvent<{ token?: string }>).detail?.token;
      if (!jeton) return;
      setBloque(false);
      setResolu(true);
      onEtatRef.current({ statut: "ok", jeton });
    };
    const surRemiseAZero = () => {
      setResolu(false);
      onEtatRef.current({ statut: "requis" });
    };
    const surErreur = (e: Event) => {
      e.stopPropagation();
      const code = (e as CustomEvent<{ code?: string }>).detail?.code ?? "";
      surRemiseAZero();
      if (code === CODE_PERIME && Date.now() - derniereRelanceRef.current > FENETRE_RELANCE_MS) {
        derniereRelanceRef.current = Date.now();
        lancerRef.current = true;
        setGeneration((g) => g + 1);
      } else if (CODES_INJOIGNABLE.has(code)) {
        void traiterEchec();
      }
    };
    widget.addEventListener("solve", surResolution);
    widget.addEventListener("reset", surRemiseAZero);
    widget.addEventListener("error", surErreur);

    /* La personne a déjà cliqué (case d'attente ou calcul périmé) : on lance
       la vérification pour elle. L'échec éventuel arrive par « error ». */
    if (lancerRef.current) {
      lancerRef.current = false;
      widget.solve?.().catch(() => {});
    }
    return () => {
      widget.removeEventListener("solve", surResolution);
      widget.removeEventListener("reset", surRemiseAZero);
      widget.removeEventListener("error", surErreur);
    };
  }, [widget, traiterEchec]);

  if (dispense) return null;

  return (
    <div>
      {endpoint ? (
        <cap-widget
          key={generation}
          ref={setWidget}
          className={resolu ? `${f.cap} ${f.capOk}` : f.cap}
          data-cap-api-endpoint={endpoint}
          data-cap-i18n-initial-state={t.label}
          data-cap-i18n-verifying-label={t.verifying}
          data-cap-i18n-solved-label={t.done}
          data-cap-i18n-error-label={t.retry}
          data-cap-i18n-verify-aria-label={t.aria}
          data-cap-i18n-verifying-aria-label={t.verifying}
          data-cap-i18n-verified-aria-label={t.done}
          data-cap-i18n-error-aria-label={t.retry}
        />
      ) : (
        /* Même gabarit que le widget : rien ne bouge quand il prend la place. */
        <button
          ref={attenteRef}
          type="button"
          className={f.capWait}
          aria-label={t.aria}
          aria-busy={clique && !bloque}
          onClick={() => {
            lancerRef.current = true;
            setClique(true);
            setArme(true);
          }}
        >
          <i aria-hidden="true" />
          {clique && !bloque ? t.verifying : t.label}
        </button>
      )}
      {bloque && (
        <p className={`${f.error} ${f.capError}`} role="alert">
          <AlertTriangle aria-hidden="true" />
          {t.blocked}
        </p>
      )}
    </div>
  );
}
