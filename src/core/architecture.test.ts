import { describe, expect, it } from "vitest";

// Règle d'architecture n°1 : rien dans core/ n'importe Phaser.
const sources = import.meta.glob<string>("./**/*.ts", { query: "?raw", import: "default", eager: true });

describe("architecture", () => {
  it("core/ ne contient aucun import de phaser", () => {
    const offenders = Object.entries(sources)
      .filter(([, code]) => /from\s+["']phaser["']|import\(\s*["']phaser["']\s*\)|require\(\s*["']phaser["']\s*\)/.test(code))
      .map(([path]) => path);
    expect(Object.keys(sources).length).toBeGreaterThan(1);
    expect(offenders).toEqual([]);
  });

  it("core/ n'utilise pas Math.random()", () => {
    const offenders = Object.entries(sources)
      .filter(([path]) => !path.endsWith(".test.ts"))
      .filter(([, code]) => /Math\.random\s*\(/.test(code))
      .map(([path]) => path);
    expect(offenders).toEqual([]);
  });
});
