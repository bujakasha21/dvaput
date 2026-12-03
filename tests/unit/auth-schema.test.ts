import { describe, expect, it } from "vitest";
import { fieldErrorsOf, loginSchema, registerSchema } from "@/lib/auth-schema";

const valid = { name: "Ana Kovačević", email: "ana@email.com", password: "tajna123", confirm: "tajna123" };
const errorsFor = (data: Partial<typeof valid>) => {
  const r = registerSchema.safeParse({ ...valid, ...data });
  return r.success ? {} : fieldErrorsOf(r.error);
};

describe("registracija", () => {
  it("prihvata ispravne podatke (i naša slova, crticu, apostrof)", () => {
    expect(errorsFor({})).toEqual({});
    expect(errorsFor({ name: "  Đorđe Šećić-Žarić " })).toEqual({});
    expect(errorsFor({ name: "Sinéad O'Brien" })).toEqual({});
  });

  it("ime: obavezno, i ime i prezime, samo slova", () => {
    expect(errorsFor({ name: "" }).name).toBe("Upiši ime i prezime.");
    expect(errorsFor({ name: "Ana" }).name).toMatch(/i ime i prezime/);
    expect(errorsFor({ name: "A B" }).name).toMatch(/i ime i prezime/);
    expect(errorsFor({ name: "Ana K0vač" }).name).toMatch(/samo slova/);
    expect(errorsFor({ name: "<script> alert" }).name).toMatch(/samo slova/);
  });

  it("email mora biti ispravan", () => {
    for (const email of ["", "ana", "ana@", "ana@email", "ana email@x.com"]) expect(errorsFor({ email }).email, email).toBeDefined();
    expect(errorsFor({ email: " Ana@Email.com " }).email).toBeUndefined();
  });

  it("šifra: 8+ znakova, slovo i broj", () => {
    expect(errorsFor({ password: "abc1", confirm: "abc1" }).password).toMatch(/8 znakova/);
    expect(errorsFor({ password: "12345678", confirm: "12345678" }).password).toMatch(/slovo/);
    expect(errorsFor({ password: "abcdefgh", confirm: "abcdefgh" }).password).toMatch(/broj/);
  });

  it("ponovljena šifra se mora poklapati", () => {
    expect(errorsFor({ confirm: "tajna124" }).confirm).toBe("Šifre se ne poklapaju.");
    expect(errorsFor({ confirm: "" }).confirm).toBe("Ponovi šifru.");
  });
});

describe("prijava", () => {
  it("traži ispravan email i šifru", () => {
    expect(loginSchema.safeParse({ email: "ana@email.com", password: "x" }).success).toBe(true);
    const r = loginSchema.safeParse({ email: "ana", password: "" });
    expect(fieldErrorsOf(r.error!)).toMatchObject({ email: expect.any(String), password: "Upiši šifru." });
  });
});
