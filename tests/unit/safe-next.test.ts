import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/utils";

describe("safeNext", () => {
  it("pušta samo putanje na sajtu", () => {
    expect(safeNext("/oglasi/novi")).toBe("/oglasi/novi");
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "evil", undefined, ["/x"]]) expect(safeNext(bad)).toBe("/moj-ormar");
  });
});
