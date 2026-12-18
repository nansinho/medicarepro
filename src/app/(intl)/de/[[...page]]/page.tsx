import { localePage } from "@/i18n/routes";

/* Pages traduites : voir src/i18n/routes.tsx. */
const route = localePage("de");

export default route.Page;
export const generateMetadata = route.generateMetadata;
export const generateStaticParams = route.generateStaticParams;
export const dynamicParams = false;
