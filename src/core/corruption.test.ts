import { describe, expect, it } from "vitest";
import { Character } from "./Character";
import { addCorruption, buyIndulgence, corruptionOf, indulgencePrice, vicesOf } from "./corruption";
import { getDb } from "./db";
import { findHero, heroCharacter, newGame } from "./GameState";
import { startRun, storeCombatResult } from "./run";
import { SaveManager, type StorageLike } from "./SaveManager";

const db = getDb();
const { max, onFall, maxVices, indulgence } = db.rules.corruption;

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

describe("corruption", () => {
  it("s'accumule sous le seuil sans vice", () => {
    const s = newGame(db, 1);
    const uid = s.party[0];
    expect(addCorruption(db, s, uid, 30)).toEqual({ heroUid: uid, gained: 30, corruption: 30, vice: null });
    addCorruption(db, s, uid, 20);
    expect(corruptionOf(s, uid)).toBe(50);
    expect(vicesOf(s, uid)).toEqual([]);
  });

  it("au seuil : un vice du péché en cours, la jauge repart de 0", () => {
    const s = newGame(db, 2);
    const uid = s.party[0];
    addCorruption(db, s, uid, max - 10);
    const r = addCorruption(db, s, uid, 25);
    expect(r.vice).not.toBeNull();
    expect(r.gained).toBe(10);
    expect(db.vice(r.vice!).sin).toBe("avarice");
    expect(vicesOf(s, uid)).toEqual([r.vice]);
    expect(corruptionOf(s, uid)).toBe(0);
  });

  it("tirage du vice déterministe (même seed, même héros, même vice)", () => {
    const a = newGame(db, 9), b = newGame(db, 9);
    expect(addCorruption(db, a, a.party[1], max).vice).toBe(addCorruption(db, b, b.party[1], max).vice);
  });

  it("pas deux fois le même vice ; au maximum de vices, la jauge reste bloquée", () => {
    const s = newGame(db, 3);
    const uid = s.party[0];
    for (let i = 0; i < maxVices; i++) addCorruption(db, s, uid, max);
    const vices = vicesOf(s, uid);
    expect(vices).toHaveLength(maxVices);
    expect(new Set(vices).size).toBe(maxVices);
    const r = addCorruption(db, s, uid, max + 50);
    expect(r).toMatchObject({ vice: null, corruption: max, gained: max });
    expect(addCorruption(db, s, uid, 10).gained).toBe(0);
  });

  it("péché sans vice : la jauge reste bloquée au seuil", () => {
    const s = newGame(db, 4);
    const empty = db.sins.findIndex((sin) => ![...db.vices.values()].some((v) => v.sin === sin.id));
    expect(empty).toBeGreaterThanOrEqual(0); // un péché pas encore écrit
    s.dungeon = db.rules.dungeonsPerSin * empty + 1;
    const r = addCorruption(db, s, s.party[0], max + 20);
    expect(r).toMatchObject({ vice: null, corruption: max });
  });

  it("les modificateurs du vice s'appliquent aux stats du héros", () => {
    const s = newGame(db, 5);
    const uid = s.party[0];
    const hero = findHero(s, uid);
    hero.vices = ["cupide"];
    const base = new Character(db, { uid, side: "hero", data: db.hero(hero.heroId), equipment: hero.equipment });
    const c = heroCharacter(db, s, uid);
    expect(c.getStat("ad")).toBeGreaterThan(base.getStat("ad"));
    expect(c.getStat("maxHp")).toBeLessThan(base.getStat("maxHp"));
  });

  it("fin de combat : Corruption reçue en combat + chute à 0 PV", () => {
    const s = newGame(db, 6);
    startRun(db, s);
    const [a, b] = s.party.map((uid) => heroCharacter(db, s, uid));
    a.combat.corruption = 5;
    b.combat.hp = 0;
    const results = storeCombatResult(db, s, [a, b]);
    expect(results.map((r) => r.gained)).toEqual([5, onFall]);
    expect(corruptionOf(s, a.uid)).toBe(5);
    expect(corruptionOf(s, b.uid)).toBe(onFall);
  });

  it("indulgence : retire de la Corruption contre de l'or, prix croissant, refusée en run", () => {
    const s = newGame(db, 7);
    const uid = s.party[0];
    addCorruption(db, s, uid, 40);
    s.gold = 1000;
    const first = indulgencePrice(db, s);
    expect(buyIndulgence(db, s, uid)).toBe(true);
    expect(corruptionOf(s, uid)).toBe(40 - indulgence.amount);
    expect(s.gold).toBe(1000 - first);
    expect(indulgencePrice(db, s)).toBe(first + indulgence.priceStep);
    expect(buyIndulgence(db, s, s.party[1])).toBe(false); // aucune Corruption
    startRun(db, s);
    expect(buyIndulgence(db, s, uid)).toBe(false);
  });

  it("Corruption et vices sont sauvegardés", () => {
    const sm = new SaveManager(new MemoryStorage());
    const s = newGame(db, 8);
    addCorruption(db, s, s.party[0], max);
    addCorruption(db, s, s.party[0], 12);
    sm.save(s);
    const loaded = sm.load(db)!;
    expect(loaded).toEqual(s);
    expect(corruptionOf(loaded, s.party[0])).toBe(12);
    expect(vicesOf(loaded, s.party[0])).toHaveLength(1);
  });

  it("une sauvegarde avec un vice inconnu est rejetée", () => {
    const storage = new MemoryStorage();
    const sm = new SaveManager(storage);
    const s = newGame(db, 10);
    findHero(s, s.party[0]).vices = ["vice_inconnu"];
    sm.save(s);
    expect(sm.load(db)).toBeNull();
  });
});
