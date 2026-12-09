export const SITE_NAME = "DocCraftly";
export const SITE_DOMAIN = "doccraftly.org";
export const SITE_URL = (process.env.NEXT_PUBLIC_BASE_URL || "https://doccraftly.org").replace(/\/+$/, "");
export const CONTACT_EMAIL = "support@doccraftly.org";
export const SITE_TAGLINE =
  "EU EN 16931 E-Invoice, ZUGFeRD, XRechnung, Factur-X, Japan Qualified Invoice & Export Document Workbench";

export function absoluteUrl(path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${clean}`;
}
