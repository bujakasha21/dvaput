import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/moj-ormar", "/poruke", "/oglasi/novi", "/oglasi/*/uredi", "/potvrda", "/nova-lozinka", "/zaboravljena-lozinka", "/*?*q="],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
