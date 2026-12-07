import { describe, expect, it } from "vitest";
import { dungeonIndexInSin, pickVariant } from "./flavor";

describe("textes d'ambiance", () => {
  it("variante dans [1, count], même seed = même variante", () => {
    for (let seed = 0; seed < 200; seed++) {
      const v = pickVariant(seed, 3);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(3);
      expect(pickVariant(seed, 3)).toBe(v);
    }
    expect(pickVariant(5, 0)).toBe(0);
  });

  it("toutes les variantes finissent par sortir", () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 200; seed++) seen.add(pickVariant(seed, 4));
    expect(seen).toEqual(new Set([1, 2, 3, 4]));
  });

  it("position du donjon dans son péché", () => {
    expect([1, 4, 5, 6, 10].map((d) => dungeonIndexInSin(d, 5))).toEqual([1, 4, 5, 1, 5]);
  });
});
