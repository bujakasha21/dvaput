import { describe, expect, it } from "vitest";
import { Category } from "@prisma/client";
import { COLLECTIONS, FEATURED_SLUGS, categoryHref, collectionWhere, getCollection } from "@/lib/collections";

describe("collections", () => {
  it("slugovi su jedinstveni i URL-sigurni", () => {
    const slugs = COLLECTIONS.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });

  it("svaka kategorija ima svoju stranicu", () => {
    for (const cat of Object.values(Category)) {
      const slug = categoryHref(cat).replace("/kategorije/", "");
      expect(getCollection(slug)?.category).toBe(cat);
    }
  });

  it("istaknuti slugovi postoje", () => {
    for (const s of FEATURED_SLUGS) expect(getCollection(s)).toBeDefined();
  });

  it("collectionWhere filtrira po spolu/kategoriji, 'sve' bez filtera", () => {
    expect(collectionWhere(getCollection("sve")!)).toEqual({});
    expect(collectionWhere(getCollection("zene")!)).toEqual({ gender: "WOMEN" });
    expect(collectionWhere(getCollection("patike")!)).toEqual({ category: "SNEAKERS" });
  });

  it("nepostojeći slug vraća undefined", () => {
    expect(getCollection("nema-me")).toBeUndefined();
  });
});
