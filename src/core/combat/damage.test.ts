import { describe, expect, it } from "vitest";
import { computeDamage } from "./damage";

describe("computeDamage", () => {
  it("applique brut × 100 / (100 + réduction), arrondi", () => {
    expect(computeDamage(100, 0)).toBe(100);
    expect(computeDamage(100, 100)).toBe(50);
    expect(computeDamage(20, 25)).toBe(16);
    expect(computeDamage(10, 10)).toBe(9); // 9.09 → 9
  });

  it("inflige au moins 1 dégât", () => {
    expect(computeDamage(0, 50)).toBe(1);
    expect(computeDamage(0.3, 500)).toBe(1);
  });

  it("une réduction négative compte pour 0", () => {
    expect(computeDamage(40, -30)).toBe(40);
  });
});
