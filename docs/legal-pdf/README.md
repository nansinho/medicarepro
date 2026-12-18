# Sources des PDF juridiques (politique de cookies, politique de confidentialité)

Les PDF officiels servis par le site sont dans `public/legal/` et figés par leur
empreinte SHA-256 dans `src/lib/legal/registry.ts`. Ce dossier contient de quoi
les régénérer à l'identique de la mise en page d'origine (v2.1, fournie par le
client) : titres en Montserrat, texte en Cambria, en-tête et pied de page.

| Fichier | Rôle |
| --- | --- |
| `cookies-v2.2.html`, `confidentialite-v2.2.html` | Texte des documents |
| `style.css` | Mise en page commune |
| `render.mjs` | Rendu PDF par Edge sans fenêtre (protocole DevTools) |
| `db-legal.mjs` | Aligne la page /confidentialite en base sur `fr/content.json` |

## Produire une nouvelle version

1. Copier les deux HTML en `-vX.Y.html`, modifier le texte, la version et la date.
2. Générer le PDF (Windows, Edge installé) :

   ```
   node docs/legal-pdf/render.mjs docs/legal-pdf/cookies-vX.Y.html public/legal/Politique_Cookies_MedicarePro_vX.Y.pdf "Politique de Cookies" "MEDICARE PRO - Politique de Cookies vX.Y - <Mois> <Année>"
   ```

   Le script récupère Montserrat Bold sur Google Fonts (en mémoire, rien n'est
   enregistré) et ajoute les espaces insécables de la typographie française.
3. Garder les anciens PDF : la preuve de consentement référence leur empreinte.
4. Mettre à jour `src/lib/legal/registry.ts` (version, fichier, SHA-256), les pages
   (`src/data/content/legal.ts`, les 6 `src/i18n/messages/*/content.json`,
   `supabase/seed.sql`), puis `npx vitest run`.
5. Après le déploiement seulement (sinon le lien du PDF mène à une erreur 404) :
   `node docs/legal-pdf/db-legal.mjs .` pour voir l'écart avec la base, puis
   `node docs/legal-pdf/db-legal.mjs . --write` pour l'appliquer.

Un document juridique ne part en ligne qu'après validation par MEDICARE PRO
(président et DPO).
