import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { newGame } from "./GameState";
import { Rng } from "./rng";
import { collectItem, companionOffer, healParty, recruitHero, replaceRunSlot, rollChest, rollCombatRewards } from "./rooms";
import { startRun } from "./run";

const db = getDb();

describe("rooms", () => {
  it("coffre : or et objets dans les bornes, déterministe", () => {
    const r = rollChest(db, new Rng(4));
    expect(r).toEqual(rollChest(db, new Rng(4)));
    expect(r.gold).toBeGreaterThanOrEqual(db.rules.loot.gold.min);
    expect(r.gold).toBeLessThanOrEqual(db.rules.loot.gold.max);
    const n = r.items.reduce((s, i) => s + i.qty, 0);
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(2);
  });

  it("récompenses de combat : or de chaque monstre", () => {
    const r = rollCombatRewards(db, new Rng(1), ["gobelin_thesauriseur", "gobelin_thesauriseur"]);
    expect(r.gold).toBeGreaterThanOrEqual(10);
    expect(r.gold).toBeLessThanOrEqual(20);
  });

  it("loot avec inventaire plein : débordement puis remplacement", () => {
    const s = newGame(db, 1);
    for (let i = 0; i < 8; i++) s.runInventory[i] = { itemId: "casque_fer", qty: 1 };
    expect(collectItem(db, s, "epee_rouillee", 1)).toBe(1);
    expect(replaceRunSlot(db, s, 3, "epee_rouillee", 1)).toEqual({ itemId: "casque_fer", qty: 1 });
    expect(s.runInventory[3]).toEqual({ itemId: "epee_rouillee", qty: 1 });
  });

  it("soin : X % des PV et de la mana, sans relever les héros à 0 PV", () => {
    const s = newGame(db, 1);
    const run = startRun(db, s);
    const [g, l] = s.party;
    run.heroes[g] = { hp: 10, mana: 0 };
    run.heroes[l] = { hp: 0, mana: 0 };
    healParty(db, s, 40);
    expect(run.heroes[g]).toEqual({ hp: 34, mana: 8 });
    expect(run.heroes[l].hp).toBe(0);
  });

  it("compagnon : recrue si moins de 4 héros, sinon bonus", () => {
    const s = newGame(db, 1);
    startRun(db, s);
    const offer = companionOffer(db, s, new Rng(1));
    expect(offer).toEqual({ kind: "recruit", heroId: "arcaniste" });
    const uid = recruitHero(db, s, "arcaniste");
    expect(s.party).toContain(uid);
    expect(s.run!.heroes[uid].hp).toBe(30);
    expect(companionOffer(db, s, new Rng(1)).kind).toBe("bonus");
  });
});
