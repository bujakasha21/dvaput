import { describe, expect, it } from "vitest";
import { fieldErrors, parseListingForm } from "@/lib/listing-schema";

const UNSPLASH = "https://images.unsplash.com/photo-1?w=1200";

function form(overrides: Record<string, string | string[] | null> = {}) {
  const base: Record<string, string | string[]> = {
    title: "Kožna jakna",
    description: "Prava koža, nošena jednu sezonu.",
    price: "120",
    category: "JACKETS",
    gender: "WOMEN",
    condition: "GOOD",
    size: "M",
    images: [UNSPLASH],
  };
  const fd = new FormData();
  for (const [k, v] of Object.entries({ ...base, ...overrides })) {
    if (v === null) continue;
    for (const item of Array.isArray(v) ? v : [v]) fd.append(k, item);
  }
  return fd;
}

describe("parseListingForm", () => {
  it("prihvata ispravan oglas i pretvara tipove", () => {
    const r = parseListingForm(form({ negotiable: "on" }));
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ price: 120, negotiable: true, shipping: false, brand: undefined });
  });

  it("prazan spol postaje UNISEX", () => {
    const r = parseListingForm(form({ gender: null }));
    expect(r.data?.gender).toBe("UNISEX");
  });

  it("odbija cijenu 0, decimalnu i praznu", () => {
    for (const price of ["0", "12.5", ""]) {
      const r = parseListingForm(form({ price }));
      expect(r.success, `cijena "${price}"`).toBe(false);
      expect(fieldErrors(r.error!)).toHaveProperty("price");
    }
  });

  it("vraća poruke po polju za obavezna polja", () => {
    const r = parseListingForm(form({ title: "ab", category: "", condition: "", images: [] }));
    const errors = fieldErrors(r.error!);
    expect(errors).toMatchObject({
      title: "Naslov je prekratak",
      category: "Izaberi kategoriju",
      condition: "Izaberi stanje",
      images: "Dodaj barem jednu sliku",
    });
  });

  it("prihvata samo slike sa dozvoljenih adresa", () => {
    const ok = ["/uploads/abc-123.webp", UNSPLASH, "https://store1.public.blob.vercel-storage.com/listings/a-b.jpg"];
    expect(parseListingForm(form({ images: ok })).success).toBe(true);

    for (const bad of ["https://evil.com/x.png", "/uploads/../.env", "javascript:alert(1)", "/uploads/x.svg"]) {
      expect(parseListingForm(form({ images: [bad] })).success, bad).toBe(false);
    }
  });

  it("najviše 5 slika", () => {
    const r = parseListingForm(form({ images: Array(6).fill(UNSPLASH) }));
    expect(fieldErrors(r.error!).images).toBe("Najviše 5 slika");
  });
});
