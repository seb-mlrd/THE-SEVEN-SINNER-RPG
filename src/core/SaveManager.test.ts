import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { equipFromChest, newGame } from "./GameState";
import { accessibleNodes, completeRoom, startRun } from "./run";
import { SAVE_VERSION, SaveManager, migrateFromV1, type StorageLike } from "./SaveManager";

const db = getDb();

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

describe("SaveManager", () => {
  it("aller-retour sauvegarde puis chargement identique (hall)", () => {
    const storage = new MemoryStorage();
    const sm = new SaveManager(storage);
    const s = newGame(db, 77);
    equipFromChest(db, s, s.party[0], "casque_fer", "helmet");
    sm.save(s);
    expect(sm.load(db)).toEqual(s);
  });

  it("aller-retour en plein run : même carte, même position", () => {
    const sm = new SaveManager(new MemoryStorage());
    const s = newGame(db, 5);
    const run = startRun(db, s);
    completeRoom(db, s, accessibleNodes(db, run)[0].id);
    sm.save(s);
    const loaded = sm.load(db)!;
    expect(loaded).toEqual(s);
    expect(accessibleNodes(db, loaded.run!).map((n) => n.id)).toEqual(accessibleNodes(db, run).map((n) => n.id));
  });

  it("ne stocke que des ids (pas d'objets de données complets)", () => {
    const storage = new MemoryStorage();
    new SaveManager(storage).save(newGame(db, 1));
    const raw = [...storage.data.values()][0];
    expect(raw).toContain(`"saveVersion":${SAVE_VERSION}`);
    expect(raw).not.toContain("baseStats");
    expect(raw).not.toContain("modifiers");
  });

  it("rejette une autre version, un JSON cassé ou un id inconnu", () => {
    const storage = new MemoryStorage();
    const sm = new SaveManager(storage);
    expect(sm.load(db)).toBeNull();
    storage.setItem("seven-sinner.save", "{ pas du json");
    expect(sm.load(db)).toBeNull();
    storage.setItem("seven-sinner.save", JSON.stringify({ saveVersion: 999, state: newGame(db, 1) }));
    expect(sm.load(db)).toBeNull();
    const s = newGame(db, 1);
    s.hallChest.push({ itemId: "objet_supprime", qty: 1 });
    sm.save(s);
    expect(sm.load(db)).toBeNull();
    sm.clear();
    expect(sm.hasSave(db)).toBe(false);
  });

  it("sauvegarde de version 1 (5 donjons par péché) : numéros de donjon convertis", () => {
    const storage = new MemoryStorage();
    const s = newGame(db, 3);
    s.dungeon = 4; // 4e donjon de l'Avarice → 2e
    storage.setItem("seven-sinner.save", JSON.stringify({ saveVersion: 1, state: s }));
    expect(new SaveManager(storage).load(db)!.dungeon).toBe(2);
    const cases: [number, number][] = [[1, 1], [2, 1], [3, 2], [4, 2], [5, 3], [6, 4], [10, 6], [11, 7]];
    for (const [v1, v2] of cases) {
      const st = newGame(db, 1);
      st.dungeon = v1;
      migrateFromV1(st);
      expect(st.dungeon).toBe(v2);
    }
  });

  it("une version inconnue est refusée", () => {
    const storage = new MemoryStorage();
    storage.setItem("seven-sinner.save", JSON.stringify({ saveVersion: 99, state: newGame(db, 1) }));
    expect(new SaveManager(storage).load(db)).toBeNull();
  });
});
