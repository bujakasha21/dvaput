import { z } from "zod";

// Pravila za registraciju i prijavu: ista u formi (odmah, po polju) i na serveru (better-auth hook)

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Upiši ime i prezime.")
  .max(60, "Najviše 60 znakova.")
  .regex(/^[\p{L}][\p{L}' .-]*$/u, "Ime može sadržavati samo slova, razmak, crticu i apostrof.")
  .refine((v) => v.split(/\s+/).filter((p) => p.length >= 2).length >= 2, "Upiši i ime i prezime (npr. Ana Kovačević).");

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Upiši email.")
  .max(254, "Email je predug.")
  .pipe(z.email("Email nije ispravan (npr. ime@email.com)."));

export const passwordSchema = z
  .string()
  .min(1, "Upiši šifru.")
  .min(8, "Šifra mora imati najmanje 8 znakova.")
  .max(128, "Šifra može imati najviše 128 znakova.")
  .regex(/\p{L}/u, "Šifra mora sadržavati barem jedno slovo.")
  .regex(/\d/, "Šifra mora sadržavati barem jedan broj.");

export const registerSchema = z
  .object({ name: nameSchema, email: emailSchema, password: passwordSchema, confirm: z.string().min(1, "Ponovi šifru.") })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Šifre se ne poklapaju." });

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Upiši šifru.") });

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** Prva greška po polju */
export function fieldErrorsOf<T>(error: z.ZodError<T>): FieldErrors<T> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0])] ??= issue.message;
  return out as FieldErrors<T>;
}

/** Jedno polje (za provjeru na blur) */
export function checkField<S extends z.ZodObject>(schema: S, field: keyof z.infer<S> & string, value: string) {
  const r = (schema.shape[field] as z.ZodType).safeParse(value);
  return r.success ? undefined : r.error.issues[0].message;
}
