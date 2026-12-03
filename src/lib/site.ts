/** Javna adresa sajta (canonical, sitemap, Open Graph) */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3000"
).replace(/\/$/, "");

export const SITE_NAME = "Dvaput";
export const SITE_DESCRIPTION =
  "Kupi i prodaj polovnu odjeću brzo i sigurno. Za resellere i sve koji žele da njihova odjeća dobije drugi život.";

/** Apsolutni URL slike (lokalni uploadi su relativni) */
export const absoluteUrl = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);
