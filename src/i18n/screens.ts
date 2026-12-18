import type { Locale } from "./config";
import fr from "./messages/fr/screens.json";
import en from "./messages/en/screens.json";
import es from "./messages/es/screens.json";
import it from "./messages/it/screens.json";
import de from "./messages/de/screens.json";
import ar from "./messages/ar/screens.json";

/* Textes des écrans du logiciel dessinés sur la vitrine (agenda,
   bilans, facturation, portail patient…), par langue. Le français
   fixe la forme : une clé absente d'une traduction fait échouer la
   compilation. */

export type Screens = typeof fr;

export const SCREENS: Record<Locale, Screens> = { fr, en, es, it, de, ar };
