import { describe, expect, it } from "vitest";
import { getDb } from "../db";
import { Rng } from "../rng";
import { bossForDungeon, encounterCost, fitsPositions, generateEncounter, monsterPool, orderByPosition, sinForDungeon, sinRoute, threatBudget } from "./encounters";

const db = getDb();

describe("encounters", () => {
  it("le budget augmente avec le donjon et l'étage, et pour une élite", () => {
    expect(threatBudget(db, 1, 1)).toBe(db.rules.threat.base);
    expect(threatBudget(db, 2, 1)).toBeGreaterThan(threatBudget(db, 1, 1));
    expect(threatBudget(db, 1, 5)).toBeGreaterThan(threatBudget(db, 1, 1));
    expect(threatBudget(db, 1, 10, true)).toBeGreaterThan(threatBudget(db, 1, 10));
  });

  it("respecte le budget, 1 à 4 ennemis, jamais de boss", () => {
    const rng = new Rng(1);
    for (let budget = 0; budget <= 20; budget += 0.5) {
      for (let k = 0; k < 10; k++) {
        const ids = generateEncounter(db, rng, budget);
        expect(ids.length).toBeGreaterThanOrEqual(1);
        expect(ids.length).toBeLessThanOrEqual(4);
        const cost = ids.reduce((s, id) => s + db.monster(id).threatCost, 0);
        if (ids.length > 1) expect(cost).toBeLessThanOrEqual(budget);
        for (const id of ids) expect(db.monster(id).tier).toBe("normal");
      }
    }
  });

  it("même seed = même rencontre", () => {
    expect(generateEncounter(db, new Rng(8), 9)).toEqual(generateEncounter(db, new Rng(8), 9));
  });

  it("3 donjons par péché : le 3e a le Thésaurier ; les autres n'ont pas de boss", () => {
    expect(db.rules.dungeonsPerSin).toBe(3);
    expect(bossForDungeon(db, 3)).toBe("boss_avarice");
    for (const d of [1, 2, 4, 5]) expect(bossForDungeon(db, d)).toBeNull();
    expect(sinForDungeon(db, 3)?.id).toBe("avarice");
    expect(sinForDungeon(db, 4)?.id).toBe("paresse");
  });

  it("les donjons de l'Avarice ne tirent que des monstres de l'Avarice", () => {
    const pool = monsterPool(db, "avarice").map((m) => m.id).sort();
    expect(pool).toEqual(["gobelin_thesauriseur", "huissier_spectral", "mimique", "percepteur_os", "preteur_gages"]);
    const rng = new Rng(3);
    for (let i = 0; i < 200; i++) {
      for (const id of generateEncounter(db, rng, 12, "avarice")) expect(db.monster(id).sin).toBe("avarice");
    }
  });

  it("un péché sans monstres retombe sur tous les monstres normaux", () => {
    const empty = db.sins.find((sin) => ![...db.monsters.values()].some((m) => m.sin === sin.id))!;
    expect(monsterPool(db, empty.id).length).toBe(monsterPool(db, undefined).length);
    expect(generateEncounter(db, new Rng(1), 9, empty.id).length).toBeGreaterThan(0);
  });

  it("place chaque monstre à ses positions : Mimique devant, Squelette mineur derrière", () => {
    const m = (id: string) => db.monster(id);
    expect(orderByPosition([m("percepteur_os"), m("gobelin_thesauriseur"), m("mimique")]).map((x) => x.id))
      .toEqual(["mimique", "gobelin_thesauriseur", "percepteur_os"]);
    expect(fitsPositions([m("mimique"), m("mimique")])).toBe(false);
    expect(fitsPositions([m("mimique"), m("gobelin_thesauriseur"), m("gobelin_thesauriseur")])).toBe(false);
    expect(fitsPositions([m("mimique"), m("gobelin_thesauriseur"), m("percepteur_os"), m("percepteur_os")])).toBe(true);
  });

  it("les rencontres tirées respectent toujours les places disponibles", () => {
    const rng = new Rng(11);
    for (let i = 0; i < 500; i++) {
      const group = generateEncounter(db, rng, 4 + (i % 12), "avarice").map((id) => db.monster(id));
      expect(fitsPositions(group)).toBe(true);
      expect(group).toEqual(orderByPosition(group));
    }
  });

  it("rencontres composées à la main : tirées seulement si elles tiennent dans le budget, mêlées au tirage", () => {
    const handmade = new Set(db.encounters.map((e) => e.enemyIds.join(",")));
    const rng = new Rng(11);
    let seen = 0;
    for (let i = 0; i < 400; i++) {
      const ids = generateEncounter(db, rng, 10, "avarice");
      if (handmade.has(ids.join(","))) seen++;
      expect(encounterCost(db, ids)).toBeLessThanOrEqual(10 + 4); // un tirage peut finir sur le monstre le moins cher
    }
    expect(seen).toBeGreaterThan(40);
    // Budget trop petit pour toute rencontre écrite : jamais tirée.
    const small = Math.min(...db.encounters.map((e) => encounterCost(db, e.enemyIds))) - 1;
    for (let i = 0; i < 100; i++) {
      const ids = generateEncounter(db, rng, small, "avarice");
      expect(db.encounters.some((e) => e.enemyIds.join(",") === ids.join(",") && encounterCost(db, ids) > small)).toBe(false);
    }
  });

  it("une rencontre écrite place chaque monstre à une de ses positions", () => {
    for (const e of db.encounters) {
      e.enemyIds.forEach((id, i) => expect(db.monster(id).positions).toContain(i + 1));
    }
  });

  it("route du péché vue du hall : donjons finis, prochain, à venir, jusqu'au boss", () => {
    expect(sinRoute(db, 2)).toEqual([
      { dungeon: 1, status: "cleared", bossId: null },
      { dungeon: 2, status: "next", bossId: null },
      { dungeon: 3, status: "later", bossId: "boss_avarice" },
    ]);
    expect(sinRoute(db, 4).map((s) => s.dungeon)).toEqual([4, 5, 6]);
    expect(sinRoute(db, 4)[0].status).toBe("next");
  });
});
