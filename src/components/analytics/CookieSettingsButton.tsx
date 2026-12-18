"use client";

import { openCookieSettings } from "./consent";

/**
 * « Gérer les cookies » : rouvre le panneau de choix, pour retirer son
 * accord aussi facilement qu'on l'a donné (exigence CNIL). Placé dans la
 * barre légale du pied de page, habillé comme ses liens.
 */
export default function CookieSettingsButton({ label, className }: { label: string; className?: string }) {
  return (
    <button type="button" className={className} onClick={openCookieSettings}>
      {label}
    </button>
  );
}
