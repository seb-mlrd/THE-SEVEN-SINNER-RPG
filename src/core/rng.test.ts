import { describe, expect, it } from "vitest";
import { Rng, deriveSeed } from "./rng";

describe("Rng", () => {
  it("même seed = même suite", () => {
    const a = new Rng(42);
    const b = new Rng(42);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("seeds différentes = suites différentes", () => {
    const a = new Rng(1);
    const b = new Rng(2);
    expect(Array.from({ length: 5 }, () => a.next())).not.toEqual(Array.from({ length: 5 }, () => b.next()));
  });

  it("next() reste dans [0, 1)", () => {
    const r = new Rng(7);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("int() respecte les bornes incluses et les atteint", () => {
    const r = new Rng(3);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const v = r.int(1, 4);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(4);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
  });

  it("pick() et weighted() sont déterministes et ignorent les poids nuls", () => {
    const r1 = new Rng(9);
    const r2 = new Rng(9);
    expect(r1.pick(["a", "b", "c"])).toBe(r2.pick(["a", "b", "c"]));
    const r = new Rng(5);
    for (let i = 0; i < 200; i++) {
      expect(r.weighted([{ value: "x", weight: 0 }, { value: "y", weight: 1 }])).toBe("y");
    }
    expect(() => r.pick([])).toThrow();
  });

  it("shuffle() garde les mêmes éléments sans modifier l'entrée", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = new Rng(11).shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...out].sort()).toEqual(input);
    expect(new Rng(11).shuffle(input)).toEqual(out);
  });

  it("deriveSeed() est stable et sensible à chaque partie", () => {
    expect(deriveSeed(1, "f2_0")).toBe(deriveSeed(1, "f2_0"));
    expect(deriveSeed(1, "f2_0")).not.toBe(deriveSeed(1, "f2_1"));
    expect(deriveSeed(12, 3)).not.toBe(deriveSeed(1, 23));
  });
});
