import "server-only";
import { Prisma, type Category } from "@prisma/client";
import { CATEGORY_LABELS } from "./constants";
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

// Padežni i množinski nastavci: "jakne"/"jakni"/"jaknama" → "jakn". Kraći korijen od 3 slova ne diramo.
const ENDINGS = ["ama", "ima", "ovi", "evi", "ova", "eva", "om", "em", "ih", "im", "a", "e", "i", "o", "u"];

export function stem(word: string) {
  for (const end of ENDINGS) {
    if (word.endsWith(end) && word.length - end.length >= 3) return word.slice(0, -end.length);
  }
  return word;
}

/** Riječi upita svedene na korijen, bez kvačica (najviše 6 riječi) */
export function searchTerms(q: string) {
  return foldDiacritics(q).split(/\s+/).filter(Boolean).slice(0, 6).map(stem);
}

/** Kategorije čiji naziv sadrži korijen: "jakne" → Jakne i kaputi, "patika" → Patike */
function categoriesMatching(term: string) {
  return (Object.keys(CATEGORY_LABELS) as Category[]).filter((c) => foldDiacritics(CATEGORY_LABELS[c]).includes(term));
}

/**
 * ID-evi oglasa gdje se svaka riječ upita (u bilo kom obliku) nalazi u naslovu,
 * brendu, opisu ili nazivu kategorije. Pretraga je bez kvačica.
 */
export async function searchListingIds(q: string) {
  const terms = searchTerms(q);
  if (!terms.length) return [];
  const conditions = terms.map((term) => {
    const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
    const categories = categoriesMatching(term);
    const inCategory = categories.length
      ? Prisma.sql` OR "category"::text IN (${Prisma.join(categories)})`
      : Prisma.empty;
    return Prisma.sql`(${fold('"title"')} LIKE ${pattern} OR ${fold('coalesce("brand", \'\')')} LIKE ${pattern} OR ${fold('"description"')} LIKE ${pattern}${inCategory})`;
  });
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Listing"
    WHERE status IN ('ACTIVE', 'RESERVED') AND ${Prisma.join(conditions, " AND ")}
    LIMIT 500`;
  return rows.map((r) => r.id);
}
