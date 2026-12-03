import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Pretraga bez obzira na kvačice: "kacket" nalazi "Kačket", "dzemper" nalazi "Džemper".
 * Upit i kolone se svode na isti oblik (mala slova, č/ć→c, š→s, ž→z, đ→dj).
 */
export function foldDiacritics(text: string) {
  return text
    .toLowerCase()
    .replace(/[čć]/g, "c")
    .replace(/š/g, "s")
    .replace(/ž/g, "z")
    .replace(/đ/g, "dj");
}

// Velika slova prevodimo eksplicitno: lower() s C lokalom ne dira ne-ASCII znakove
const fold = (column: string) =>
  Prisma.raw(`lower(replace(replace(translate(${column}, 'čćšžČĆŠŽ', 'ccszCCSZ'), 'đ', 'dj'), 'Đ', 'Dj'))`);

/** ID-evi oglasa čiji naslov, brend ili opis sadrže upit (bez kvačica) */
export async function searchListingIds(q: string) {
  const pattern = `%${foldDiacritics(q).replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Listing"
    WHERE status IN ('ACTIVE', 'RESERVED')
      AND (${fold('"title"')} LIKE ${pattern} OR ${fold('coalesce("brand", \'\')')} LIKE ${pattern} OR ${fold('"description"')} LIKE ${pattern})
    LIMIT 500`;
  return rows.map((r) => r.id);
}
