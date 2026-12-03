import { z } from "zod";
import { Category, Condition, Gender } from "@prisma/client";
import { MAX_IMAGES } from "./constants";

// Validacija forme oglasa (dijele je server action i testovi)
export const listingSchema = z.object({
  title: z.string().trim().min(3, "Naslov je prekratak").max(80, "Najviše 80 znakova"),
  description: z.string().trim().min(10, "Opiši artikal sa barem 10 znakova").max(2000),
  price: z.coerce.number({ error: "Unesi cijenu" }).int("Cijena mora biti cijeli broj").min(1, "Cijena mora biti veća od 0").max(100000),
  category: z.enum(Category, { error: "Izaberi kategoriju" }),
  gender: z.enum(Gender),
  condition: z.enum(Condition, { error: "Izaberi stanje" }),
  size: z.string().trim().max(20).optional(),
  brand: z.string().trim().max(40).optional(),
  color: z.string().trim().max(30).optional(),
  material: z.string().trim().max(40).optional(),
  city: z.string().trim().max(40).optional(),
  negotiable: z.boolean(),
  shipping: z.boolean(),
  images: z
    .array(z.string().regex(/^(\/uploads\/[\w-]+\.(webp|jpe?g|png)|https:\/\/images\.unsplash\.com\/.+|https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com\/listings\/[\w-]+\.(webp|jpe?g|png))$/))
    .min(1, "Dodaj barem jednu sliku")
    .max(MAX_IMAGES, `Najviše ${MAX_IMAGES} slika`),
});

export function parseListingForm(formData: FormData) {
  const empty = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : String(v));
  return listingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    price: formData.get("price"),
    category: empty(formData.get("category")),
    gender: formData.get("gender") ?? "UNISEX",
    condition: empty(formData.get("condition")),
    size: empty(formData.get("size")),
    brand: empty(formData.get("brand")),
    color: empty(formData.get("color")),
    material: empty(formData.get("material")),
    city: empty(formData.get("city")),
    negotiable: formData.get("negotiable") === "on",
    shipping: formData.get("shipping") === "on",
    images: formData.getAll("images").map(String),
  });
}

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0]);
    errors[key] ??= issue.message;
  }
  return errors;
}
