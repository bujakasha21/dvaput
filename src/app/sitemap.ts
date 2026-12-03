import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { COLLECTIONS, collectionHref } from "@/lib/collections";
import { SITE_URL } from "@/lib/site";

// Svježa lista oglasa svakih sat vremena
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [listings, sellers] = await Promise.all([
    prisma.listing.findMany({ where: { status: { in: ["ACTIVE", "RESERVED"] } }, select: { id: true, updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 5000 }),
    prisma.user.findMany({ where: { listings: { some: { status: "ACTIVE" } } }, select: { id: true, updatedAt: true }, take: 5000 }),
  ]);

  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    ...COLLECTIONS.map((c) => ({ url: `${SITE_URL}${collectionHref(c.slug)}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...listings.map((l) => ({ url: `${SITE_URL}/oglasi/${l.id}`, lastModified: l.updatedAt, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...sellers.map((u) => ({ url: `${SITE_URL}/korisnici/${u.id}`, lastModified: u.updatedAt, changeFrequency: "weekly" as const, priority: 0.4 })),
    ...["/uslovi", "/privatnost"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
