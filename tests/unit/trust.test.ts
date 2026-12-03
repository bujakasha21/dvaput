import { describe, expect, it } from "vitest";
import { trustLevel } from "@/lib/queries";

describe("trustLevel", () => {
  it.each([
    [0, 0, "new"],
    [5, 1, "good"],
    [4.7, 5, "top"],
    [4.7, 4, "good"],
    [4, 10, "good"],
    [3.9, 10, "ok"],
  ] as const)("prosjek %s, %s dojmova → %s", (avg, count, level) => {
    expect(trustLevel(avg, count).level).toBe(level);
  });
});
