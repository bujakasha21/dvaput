import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { foldDiacritics, searchListingIds } from "@/lib/search";

afterAll(() => prisma.$disconnect());

const titlesFor = async (q: string) => {
  const ids = await searchListingIds(q);
  return (await prisma.listing.findMany({ where: { id: { in: ids } }, select: { title: true } })).map((l) => l.title);
};

describe("pretraga bez kvačica", () => {
  it("foldDiacritics", () => {
    expect(foldDiacritics("Kačket ĆUŠKA Đon Žuti")).toBe("kacket cuska djon zuti");
  });

  it("nalazi s i bez kvačica, u naslovu, brendu i opisu", async () => {
    expect(await titlesFor("kacket")).toContain("Kačket bež");
    expect(await titlesFor("KAČKET")).toContain("Kačket bež");
    expect(await titlesFor("kozna")).toContain("Kožna torba braon");
    expect(await titlesFor("cvjetice")).toContain("Ljetna haljina na cvjetiće");
    expect(await titlesFor("massimo")).toContain("Kožna torba braon");
    expect(await titlesFor("kemijski")).toContain("Zimski kaput camel");
  });

  it("ne vraća prodane i tretira % i _ kao obične znakove", async () => {
    expect(await titlesFor("levi")).toEqual([]);
    expect(await titlesFor("%")).toEqual([]);
    expect(await titlesFor("_")).toEqual([]);
  });
});
