import { describe, expect, it } from "vitest";
import { computeStat } from "./stats";
import type { Stats } from "./types";

const base: Stats = { maxHp: 50, maxMana: 10, ad: 10, ap: 0, defense: 0, magicRes: 0, speed: 3 };

describe("computeStat", () => {
  it("sans modificateur = stat de base", () => {
    expect(computeStat(base, "ad", [])).toBe(10);
  });

  it("applique tous les fixes avant les pourcentages", () => {
    // (10 + 2 + 3) × (1 + (20 + 30) / 100) = 15 × 1.5 = 22.5 → 23
    const mods = [
      { stat: "ad" as const, type: "percent" as const, value: 20 },
      { stat: "ad" as const, type: "flat" as const, value: 2 },
      { stat: "ad" as const, type: "percent" as const, value: 30 },
      { stat: "ad" as const, type: "flat" as const, value: 3 },
    ];
    expect(computeStat(base, "ad", mods)).toBe(23);
  });

  it("ignore les modificateurs des autres stats et accepte les malus", () => {
    const mods = [
      { stat: "speed" as const, type: "flat" as const, value: 5 },
      { stat: "ad" as const, type: "percent" as const, value: -50 },
    ];
    expect(computeStat(base, "ad", mods)).toBe(5);
    expect(computeStat(base, "speed", mods)).toBe(8);
  });
});
