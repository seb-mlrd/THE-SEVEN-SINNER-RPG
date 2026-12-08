import { describe, expect, it } from "vitest";
import { corruptionOf } from "./corruption";
import { getDb } from "./db";
import { heroCharacter, newGame, type GameState } from "./GameState";
import { Rng } from "./rng";
import { roomContent, runMap, startRun } from "./run";
import { needsHeroChoice, pickTemptation, resolveTemptation } from "./temptations";

const db = getDb();

function inRun(seed: number): GameState {
  const s = newGame(db, seed);
  startRun(db, s);
  return s;
}

describe("tentations", () => {
  it("au moins 3 tentations de l'Avarice, tirées seulement dans leur péché", () => {
    expect([...db.temptations.values()].filter((t) => t.sin === "avarice").length).toBeGreaterThanOrEqual(3);
    expect(db.temptation(pickTemptation(db, new Rng(1), "avarice")!).sin).toBe("avarice");
    const empty = db.sins.find((sin) => ![...db.temptations.values()].some((tp) => tp.sin === sin.id))!;
    expect(pickTemptation(db, new Rng(1), empty.id)).toBeNull();
  });

  it("le gisant : or au run et Corruption au héros choisi", () => {
    const s = inRun(1);
    const uid = s.party[1];
    const choice = db.temptation("gisant_aux_pieces").choices[0];
    expect(needsHeroChoice(choice)).toBe(true);
    const r = resolveTemptation(db, s, "f2_0", "gisant_aux_pieces", 0, uid);
    expect(r.gold).toBe(60);
    expect(s.run!.gold).toBe(60);
    expect(corruptionOf(s, uid)).toBe(25);
    expect(corruptionOf(s, s.party[0])).toBe(0);
    expect(r.corruption).toHaveLength(1);
  });

  it("un choix qui vise un héros refuse un héros absent ou à terre", () => {
    const s = inRun(2);
    expect(() => resolveTemptation(db, s, "f2_0", "gisant_aux_pieces", 0)).toThrow();
    s.run!.heroes[s.party[0]].hp = 0;
    expect(() => resolveTemptation(db, s, "f2_0", "gisant_aux_pieces", 0, s.party[0])).toThrow();
  });

  it("passer son chemin ne change rien", () => {
    const s = inRun(3);
    const before = structuredClone(s);
    const r = resolveTemptation(db, s, "f2_0", "coffre_scelle", null);
    expect(r).toMatchObject({ gold: 0, items: [], corruption: [], hp: [], enemyIds: null });
    expect(s).toEqual(before);
  });

  it("la balance : perte de 30 % des PV max (jamais sous 1 PV) contre un équipement", () => {
    const s = inRun(4);
    const uid = s.party[0];
    const maxHp = heroCharacter(db, s, uid).getStat("maxHp");
    const r = resolveTemptation(db, s, "f3_0", "balance_changeur", 0, uid);
    expect(s.run!.heroes[uid].hp).toBe(maxHp - Math.round(maxHp * 0.3));
    expect(r.hp).toEqual([{ heroUid: uid, change: -Math.round(maxHp * 0.3) }]);
    expect(r.items).toHaveLength(1);
    expect(db.item(r.items[0].itemId).slot).toBeDefined();
    s.run!.heroes[uid].hp = 3;
    resolveTemptation(db, s, "f3_0", "balance_changeur", 0, uid);
    expect(s.run!.heroes[uid].hp).toBe(1);
  });

  it("le coffre scellé : déterministe par salle, et une Mimique environ 1 fois sur 3", () => {
    let fights = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const a = inRun(seed), b = inRun(seed);
      const ra = resolveTemptation(db, a, "f4_1", "coffre_scelle", 0, a.party[0]);
      expect(resolveTemptation(db, b, "f4_1", "coffre_scelle", 0, b.party[0])).toEqual(ra);
      if (ra.enemyIds) {
        fights++;
        expect(ra.enemyIds).toEqual(["mimique"]);
        expect(ra.items).toEqual([]);
      } else {
        expect(ra.items).toHaveLength(1);
      }
    }
    expect(fights).toBeGreaterThan(8);
    expect(fights).toBeLessThan(35);
  });

  it("une salle Tentation de la carte donne une tentation du péché", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = inRun(seed);
      const node = runMap(db, s.run!).floors.flat().find((n) => n.type === "temptation");
      if (!node) continue;
      const content = roomContent(db, s, node.id);
      expect(content.kind).toBe("temptation");
      if (content.kind === "temptation") expect(db.temptation(content.temptationId).sin).toBe("avarice");
      return;
    }
    throw new Error("aucune salle Tentation sur 30 cartes");
  });
});
