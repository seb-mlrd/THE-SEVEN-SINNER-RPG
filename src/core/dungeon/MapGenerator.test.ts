import { describe, expect, it } from "vitest";
import { getDb } from "../db";
import { findNode, generateMap, type DungeonMap, type MapNode } from "./MapGenerator";

const rules = getDb().rules.map;
const all = (m: DungeonMap) => m.floors.flat();

function reachableFrom(map: DungeonMap, id: string): Set<string> {
  const seen = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    if (seen.has(cur)) continue;
    seen.add(cur);
    stack.push(...findNode(map, cur).next);
  }
  return seen;
}

function paths(map: DungeonMap): MapNode[][] {
  const out: MapNode[][] = [];
  const walk = (n: MapNode, acc: MapNode[]) => {
    const p = [...acc, n];
    if (n.next.length === 0) out.push(p);
    for (const id of n.next) walk(findNode(map, id), p);
  };
  walk(findNode(map, map.startId), []);
  return out;
}

const seeds = Array.from({ length: 200 }, (_, i) => i * 7919 + 13);

describe("generateMap", () => {
  it("même seed = même carte", () => {
    expect(generateMap(42, rules, "elite")).toEqual(generateMap(42, rules, "elite"));
    expect(generateMap(42, rules, "elite")).not.toEqual(generateMap(43, rules, "elite"));
  });

  it("10 étages : 1 salle au départ, 2 ou 3 ensuite, 1 salle finale", () => {
    for (const seed of seeds) {
      const m = generateMap(seed, rules, "elite");
      expect(m.floors).toHaveLength(10);
      expect(m.floors[0]).toHaveLength(1);
      expect(m.floors[9]).toHaveLength(1);
      for (const f of m.floors.slice(1, -1)) {
        expect(f.length).toBeGreaterThanOrEqual(2);
        expect(f.length).toBeLessThanOrEqual(3);
      }
      expect(findNode(m, m.endId).type).toBe("elite");
      expect(findNode(m, m.startId).type).toBe("monsters");
    }
  });

  it("la salle finale est le boss dans un donjon boss", () => {
    const m = generateMap(1, rules, "boss");
    expect(findNode(m, m.endId).type).toBe("boss");
  });

  it("toute salle est accessible et mène à la salle finale ; liens vers l'étage suivant uniquement", () => {
    for (const seed of seeds) {
      const m = generateMap(seed, rules, "elite");
      const fromStart = reachableFrom(m, m.startId);
      for (const n of all(m)) {
        expect(fromStart.has(n.id)).toBe(true);
        expect(reachableFrom(m, n.id).has(m.endId)).toBe(true);
        for (const id of n.next) expect(findNode(m, id).floor).toBe(n.floor + 1);
        if (n.floor > 1 && n.floor < 10) {
          expect(n.next.length).toBeGreaterThanOrEqual(1);
          expect(n.next.length).toBeLessThanOrEqual(2);
        }
      }
      expect(findNode(m, m.endId).next).toEqual([]);
    }
  });

  it("pas deux salles de soin consécutives, au moins une salle de soin avant l'étage 10", () => {
    for (const seed of seeds) {
      const m = generateMap(seed, rules, "elite");
      for (const n of all(m)) {
        if (n.type !== "heal") continue;
        for (const id of n.next) expect(findNode(m, id).type).not.toBe("heal");
      }
      expect(all(m).some((n) => n.type === "heal" && n.floor < 10)).toBe(true);
    }
  });

  it("les types tirés couvrent les 4 types de salles", () => {
    const types = new Set(seeds.flatMap((s) => all(generateMap(s, rules, "elite")).map((n) => n.type)));
    for (const t of ["monsters", "loot", "heal", "companion"]) expect(types.has(t as MapNode["type"])).toBe(true);
  });

  it("chaque chemin traverse les 10 étages", () => {
    const m = generateMap(5, rules, "elite");
    for (const p of paths(m)) expect(p.map((n) => n.floor)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});
