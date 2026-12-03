import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { sniffImageType } from "@/lib/image-type";

const bytes = (...b: number[]) => new Uint8Array(b);

describe("sniffImageType", () => {
  it("prepoznaje PNG, JPEG i WEBP po sadržaju", () => {
    expect(sniffImageType(readFileSync(path.join(__dirname, "../e2e/fixtures/shirt.png")))).toBe("image/png");
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
  });

  it("odbija HTML/SVG preobučen u sliku i prazan fajl", () => {
    expect(sniffImageType(new TextEncoder().encode("<html><script>alert(1)</script>"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("RIFF\0\0\0\0WAVEfmt "))).toBeNull();
    expect(sniffImageType(bytes())).toBeNull();
  });
});
