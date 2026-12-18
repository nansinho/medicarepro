import { BtnRow, Section, Sub, Text, Title } from "@/components/site/Kit";
import { LinksRow } from "@/components/site/Blocks";
import { getUi, lp } from "@/i18n/server";

/* Page introuvable, dans l'habillage de la vitrine (en-tête et pied de page),
   dans la langue de la page. */
export default function NotFoundView() {
  const ui = getUi();
  const t = ui.notFound;
  return (
    <>
      <Section hero center tint="white" edge={1}>
        <Title as="h1">{t.title}</Title>
        <Sub>{t.sub}</Sub>
        <div style={{ marginTop: 18 }}>
          <Text>{t.text}</Text>
        </div>
        <BtnRow
          links={[
            { label: t.home, href: lp("/") },
            { label: t.contact, href: lp("/contact") },
          ]}
        />
      </Section>
      <Section tint="violet" tight>
        <LinksRow
          links={Object.entries(t.links).map(([href, label]) => ({ label, href: lp(href) }))}
        />
      </Section>
    </>
  );
}
