import { describe, expect, it } from "vitest";
import { cn, formatPrice, initials, plural } from "@/lib/utils";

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

describe("plural", () => {
  it("bira oblik po broju", () => {
    const f: [string, string, string] = ["artikal", "artikla", "artikala"];
    expect([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111].map((n) => `${n} ${plural(n, f)}`)).toEqual([
      "1 artikal", "2 artikla", "4 artikla", "5 artikala", "11 artikala", "12 artikala", "14 artikala", "21 artikal", "22 artikla", "25 artikala", "101 artikal", "111 artikala",
    ]);
  });
});
