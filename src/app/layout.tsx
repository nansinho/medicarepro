import type { Metadata, Viewport } from "next";
import { Figtree, Inter, JetBrains_Mono, Poppins } from "next/font/google";
import { JSONLD_ORG, JSONLD_SOFTWARE } from "@/data/content/site";
import Analytics from "@/components/analytics/Analytics";
import { measurementId } from "@/components/analytics/config";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-head",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
  /* Sur la vitrine, seuls les titres du méga-menu l'emploient (connexion et
     back office aussi) : chargée à la demande, sans concurrencer le haut de
     page au premier affichage. */
  preload: false,
});

const poppins = Poppins({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* Police des écrans du logiciel montrés sur la vitrine (ordinateur,
   téléphone) : celle d'une interface d'app, distincte des titres du site. */
const inter = Inter({
  variable: "--font-app",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

/* Chasse fixe du back office : montants, références Monetico, RUM SEPA,
   numéros de facture. Sans elle, tous ces `font-mono` tombaient sur la
   police système (Consolas ici, Menlo ailleurs) — des chiffres de largeurs
   différentes d'un poste à l'autre dans des colonnes de comptabilité.
   La vitrine ne l'utilise pas : pas de préchargement, elle ne coûte rien au site. */
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-admin",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
});

/* viewport-fit=cover : nécessaire pour que env(safe-area-inset-*) se résolve
   sur les iPhone à encoche (pastille « Je m'abonne » + footer mobile). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://medicarepro.fr"),
  title: {
    default: "MediCare Pro | Le logiciel tout-en-un des pédicures-podologues",
    template: "%s | MediCare Pro",
  },
  description:
    "MediCare Pro : logiciel complet de gestion de cabinet pour podologues. Dossiers patients, consultations, facturation automatisée, signature électronique, comptabilité et conformité RGPD. Hébergement HDS en France.",
  keywords: [
    "logiciel podologue",
    "gestion cabinet podologie",
    "logiciel médical",
    "facturation podologue",
    "HDS",
    "RGPD",
  ],
  authors: [{ name: "MediCare Pro" }],
  openGraph: {
    title: "MediCare Pro | Le logiciel tout-en-un des pédicures-podologues",
    description:
      "Le logiciel complet de gestion pour podologues : dossiers patients, bilans, facturation automatisée, comptabilité et conformité RGPD. Hébergement HDS en France.",
    locale: "fr_FR",
    type: "website",
    siteName: "MediCare Pro",
  },
  robots: { index: true, follow: true },
};

/* Données structurées schema.org : aident Google à comprendre que MediCare Pro
   est un logiciel SaaS destiné aux podologues (rich results, panneau de marque).
   Payloads centralisés dans le contenu du site (JSON-LD piloté par la DB plus tard). */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [JSONLD_ORG, JSONLD_SOFTWARE],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${figtree.variable} ${poppins.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        {children}
        {/* Mesure d'audience + bandeau de consentement CNIL. Inactif tant que
            l'ID de mesure GA4 n'est pas renseigné (figé à la construction). */}
        <Analytics gaId={measurementId()} />
      </body>
    </html>
  );
}
