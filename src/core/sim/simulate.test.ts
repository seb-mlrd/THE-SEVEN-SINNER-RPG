import { describe, expect, it } from "vitest";
import { getDb } from "../db";
import { simulate } from "./simulate";

const db = getDb();
const small = { seeds: 4, firstSeed: 1, dungeons: 2 };

describe("simulation d'équilibrage", () => {
  it("mêmes options = mêmes chiffres", () => {
    expect(simulate(db, small)).toEqual(simulate(db, small));
  });

  it("chiffres cohérents : chaque campagne tente le donjon 1, on ne continue qu'après une victoire", () => {
    const r = simulate(db, small);
    expect(r.perDungeon.map((d) => d.dungeon)).toEqual([1, 2]);
    expect(r.perDungeon[0].attempts).toBe(small.seeds);
    for (const d of r.perDungeon) {
      expect(d.wins).toBeLessThanOrEqual(d.attempts);
      expect(d.combats).toBeGreaterThan(0);
      expect(d.rounds).toBeGreaterThanOrEqual(d.combats);
    }
    expect(r.perDungeon[1].attempts).toBe(r.perDungeon[0].wins);
    expect(r.cleared).toBe(r.perDungeon[1].wins);
  });

  it("la composition demandée remplace l'équipe de départ et change le résultat", () => {
    const solo = simulate(db, { ...small, seeds: 6, dungeons: 1, party: ["arcaniste"] });
    const full = simulate(db, { ...small, seeds: 6, dungeons: 1, party: ["gardien", "lame", "pretresse", "arcaniste"] });
    expect(solo.perDungeon[0].wins).toBeLessThan(full.perDungeon[0].wins);
  });
});
