import type { Locale } from "./config";
import fr from "./messages/fr/ui.json";
import en from "./messages/en/ui.json";
import es from "./messages/es/ui.json";
import it from "./messages/it/ui.json";
import de from "./messages/de/ui.json";
import ar from "./messages/ar/ui.json";

/* Libellés de l'interface de la vitrine (boutons, fils d'Ariane,
   formulaire, recherche…), par langue. Le français fixe la forme :
   une clé absente d'une traduction fait échouer la compilation. */

export type Ui = typeof fr;

export const UI: Record<Locale, Ui> = { fr, en, es, it, de, ar };

export { around, fmt } from "./format";
