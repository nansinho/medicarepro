import type { Locale } from "@/i18n/config";

/* ============================================================
   Textes de la bannière de consentement, dans les six langues du
   site. Rangés ici plutôt que dans src/i18n/messages : la bannière
   est montée par le layout racine, hors du fournisseur de langue de
   la vitrine, et doit fonctionner seule.
   ============================================================ */

export type ConsentMessages = {
  region: string;
  title: string;
  body: string;
  more: string;
  accept: string;
  refuse: string;
  customize: string;
  save: string;
  back: string;
  necessaryTitle: string;
  necessaryBody: string;
  alwaysOn: string;
  analyticsTitle: string;
  analyticsBody: string;
};

export const CONSENT_MESSAGES: Record<Locale, ConsentMessages> = {
  fr: {
    region: "Gestion des cookies",
    title: "Votre accord pour mesurer l'audience",
    body: "Avec votre accord, nous mesurons la fréquentation du site avec Google Analytics pour l'améliorer. Rien n'est déposé si vous refusez, et vous pouvez changer d'avis à tout moment avec le lien « Gérer les cookies » en bas de page.",
    more: "En savoir plus",
    accept: "Accepter",
    refuse: "Refuser",
    customize: "Personnaliser",
    save: "Enregistrer mes choix",
    back: "Retour",
    necessaryTitle: "Indispensables",
    necessaryBody: "Retiennent votre choix sur les cookies. Ils restent dans votre navigateur et ne servent à aucun suivi.",
    alwaysOn: "Toujours actifs",
    analyticsTitle: "Mesure d'audience (Google Analytics)",
    analyticsBody: "Statistiques de visite : pages consultées, provenance des visites, pays et type d'appareil. Cookies conservés 13 mois au plus.",
  },
  en: {
    region: "Cookie settings",
    title: "Your consent to audience measurement",
    body: "With your consent, we measure traffic on this site with Google Analytics to improve it. Nothing is stored if you decline, and you can change your mind at any time with the “Manage cookies” link at the bottom of the page.",
    more: "Learn more",
    accept: "Accept",
    refuse: "Decline",
    customize: "Customise",
    save: "Save my choices",
    back: "Back",
    necessaryTitle: "Essential",
    necessaryBody: "Remember your cookie choice. They stay in your browser and are never used for tracking.",
    alwaysOn: "Always on",
    analyticsTitle: "Audience measurement (Google Analytics)",
    analyticsBody: "Visit statistics: pages viewed, where visits come from, country and device type. Cookies kept for 13 months at most.",
  },
  es: {
    region: "Gestión de cookies",
    title: "Su consentimiento para medir la audiencia",
    body: "Con su consentimiento, medimos la visita del sitio con Google Analytics para mejorarlo. Si lo rechaza, no se guarda nada, y puede cambiar de opinión en cualquier momento con el enlace «Gestionar cookies» al pie de la página.",
    more: "Más información",
    accept: "Aceptar",
    refuse: "Rechazar",
    customize: "Personalizar",
    save: "Guardar mis preferencias",
    back: "Volver",
    necessaryTitle: "Imprescindibles",
    necessaryBody: "Recuerdan su elección sobre las cookies. Permanecen en su navegador y no sirven para ningún seguimiento.",
    alwaysOn: "Siempre activas",
    analyticsTitle: "Medición de audiencia (Google Analytics)",
    analyticsBody: "Estadísticas de visita: páginas consultadas, origen de las visitas, país y tipo de dispositivo. Cookies conservadas 13 meses como máximo.",
  },
  it: {
    region: "Gestione dei cookie",
    title: "Il suo consenso alla misurazione dell'audience",
    body: "Con il suo consenso, misuriamo le visite al sito con Google Analytics per migliorarlo. Se rifiuta non viene salvato nulla, e può cambiare idea in qualsiasi momento con il link «Gestisci i cookie» in fondo alla pagina.",
    more: "Per saperne di più",
    accept: "Accetta",
    refuse: "Rifiuta",
    customize: "Personalizza",
    save: "Salva le mie scelte",
    back: "Indietro",
    necessaryTitle: "Indispensabili",
    necessaryBody: "Ricordano la sua scelta sui cookie. Restano nel suo browser e non servono a nessun tracciamento.",
    alwaysOn: "Sempre attivi",
    analyticsTitle: "Misurazione dell'audience (Google Analytics)",
    analyticsBody: "Statistiche di visita: pagine consultate, provenienza delle visite, paese e tipo di dispositivo. Cookie conservati al massimo 13 mesi.",
  },
  de: {
    region: "Cookie-Einstellungen",
    title: "Ihre Einwilligung zur Reichweitenmessung",
    body: "Mit Ihrer Einwilligung messen wir die Besuche dieser Website mit Google Analytics, um sie zu verbessern. Lehnen Sie ab, wird nichts gespeichert, und Sie können Ihre Wahl jederzeit über den Link „Cookies verwalten“ unten auf der Seite ändern.",
    more: "Mehr erfahren",
    accept: "Akzeptieren",
    refuse: "Ablehnen",
    customize: "Anpassen",
    save: "Auswahl speichern",
    back: "Zurück",
    necessaryTitle: "Unverzichtbar",
    necessaryBody: "Speichern Ihre Cookie-Auswahl. Sie bleiben in Ihrem Browser und dienen keiner Nachverfolgung.",
    alwaysOn: "Immer aktiv",
    analyticsTitle: "Reichweitenmessung (Google Analytics)",
    analyticsBody: "Besuchsstatistiken: aufgerufene Seiten, Herkunft der Besuche, Land und Gerätetyp. Cookies werden höchstens 13 Monate gespeichert.",
  },
  ar: {
    region: "إدارة ملفات تعريف الارتباط",
    title: "موافقتكم على قياس عدد الزوار",
    body: "بموافقتكم، نقيس زيارات الموقع باستخدام Google Analytics لتحسينه. لا يُحفظ أي شيء إذا رفضتم، ويمكنكم تغيير رأيكم في أي وقت عبر رابط «إدارة ملفات تعريف الارتباط» أسفل الصفحة.",
    more: "معرفة المزيد",
    accept: "قبول",
    refuse: "رفض",
    customize: "تخصيص",
    save: "حفظ اختياراتي",
    back: "رجوع",
    necessaryTitle: "ضرورية",
    necessaryBody: "تحفظ اختياركم بشأن ملفات تعريف الارتباط. تبقى في متصفحكم ولا تُستخدم لأي تتبع.",
    alwaysOn: "مفعّلة دائمًا",
    analyticsTitle: "قياس عدد الزوار (Google Analytics)",
    analyticsBody: "إحصاءات الزيارات: الصفحات التي تمت زيارتها، ومصدر الزيارات، والبلد، ونوع الجهاز. تُحفظ ملفات تعريف الارتباط 13 شهرًا كحد أقصى.",
  },
};
