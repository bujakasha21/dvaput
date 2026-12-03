import { describe, expect, it } from "vitest";
import { cn, formatPrice, initials } from "@/lib/utils";

describe("formatPrice", () => {
  it("dodaje KM i razdvaja hiljade", () => {
    expect(formatPrice(12)).toBe("12 KM");
    expect(formatPrice(1234)).toBe("1.234 KM");
    expect(formatPrice(100000)).toBe("100.000 KM");
  });
});

describe("initials", () => {
  it("uzima prva slova do dva", () => {
    expect(initials("Ana Kovačević")).toBe("AK");
    expect(initials("ana maria kovač")).toBe("AM");
    expect(initials("Lejla")).toBe("L");
  });

  it("podnosi višak razmaka i prazno ime", () => {
    expect(initials("  Ana   Kovačević ")).toBe("AK");
    expect(initials("")).toBe("");
  });
});

describe("cn", () => {
  it("spaja klase i rješava tailwind konflikte", () => {
    expect(cn("p-2", false && "hidden", "p-4")).toBe("p-4");
  });
});
