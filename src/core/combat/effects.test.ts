import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Inventory } from "../Inventory";
import { Rng } from "../rng";
import { applyEffect, returnStolenItems } from "./effects";

const db = getDb();
const lame = () => new Character(db, { uid: "lame", side: "hero", data: db.hero("lame") });
const gobelin = () => new Character(db, { uid: "gobelin", side: "enemy", data: db.monster("gobelin_thesauriseur") });
const ctx = (inventory?: Inventory) => ({ db, rng: new Rng(3), bus: new EventBus(), inventory });

describe("applyEffect", () => {
  it("corrupt : s'ajoute à la Corruption de combat d'un héros, sans effet sur un monstre", () => {
    const hero = lame(), monster = gobelin();
    const c = ctx();
    const seen: number[] = [];
    c.bus.on("corruption_gained", (e) => seen.push(e.amount));
    applyEffect({ type: "corrupt", amount: 5 }, monster, hero, c);
    applyEffect({ type: "corrupt", amount: 5 }, monster, hero, c);
    applyEffect({ type: "corrupt", amount: 5 }, hero, monster, c);
    expect(hero.combat.corruption).toBe(10);
    expect(monster.combat.corruption).toBe(0);
    expect(seen).toEqual([5, 5]);
  });

  it("damage : stat × ratio, réduite par la défense", () => {
    const a = lame(), t = gobelin(); // ad 14 ; gobelin : défense 6, 26 PV
    applyEffect({ type: "damage", damageType: "physical", scaling: "ad", ratio: 1.5 }, a, t, ctx());
    expect(t.combat.hp).toBe(26 - Math.round((21 * 100) / 106));
  });

  it("damage magique utilise magicRes et les PV ne passent pas sous 0", () => {
    const a = lame(), t = gobelin();
    applyEffect({ type: "damage", damageType: "magic", scaling: "ad", ratio: 100 }, a, t, ctx());
    expect(t.combat.hp).toBe(0);
    expect(t.alive).toBe(false);
  });

  it("heal : flat + stat × ratio, plafonné aux PV max ; un mort n'est pas soigné", () => {
    const priest = new Character(db, { uid: "p", side: "hero", data: db.hero("pretresse") }); // ap 14
    const t = lame();
    t.combat.hp = 10;
    applyEffect({ type: "heal", scaling: "ap", ratio: 1, flat: 2 }, priest, t, ctx());
    expect(t.combat.hp).toBe(26);
    applyEffect({ type: "heal", flat: 999 }, priest, t, ctx());
    expect(t.combat.hp).toBe(42);
    t.combat.hp = 0;
    applyEffect({ type: "heal", flat: 10 }, priest, t, ctx());
    expect(t.combat.hp).toBe(0);
  });

  it("restoreMana plafonne à la mana max", () => {
    const t = lame();
    t.combat.mana = 15;
    applyEffect({ type: "restoreMana", flat: 30 }, t, t, ctx());
    expect(t.combat.mana).toBe(20);
  });

  it("applyStatus calcule la puissance à la pose et respecte la chance", () => {
    const a = lame(), t = gobelin();
    applyEffect({ type: "applyStatus", statusId: "saignement", turns: 3, scaling: "ad", ratio: 0.5, flat: 1 }, a, t, ctx());
    expect(t.combat.statuses[0]).toMatchObject({ dataId: "saignement", power: 8, turnsLeft: 3 });
    const t2 = gobelin();
    applyEffect({ type: "applyStatus", statusId: "poison", turns: 3, chance: 0 }, a, t2, ctx());
    expect(t2.combat.statuses).toEqual([]);
  });

  it("stealItem vole 1 objet ; la mort du voleur le rend", () => {
    const inv = new Inventory();
    inv.add(db.item("potion_soin"), 2);
    const boss = new Character(db, { uid: "boss", side: "enemy", data: db.monster("boss_avarice") });
    const c = ctx(inv);
    applyEffect({ type: "stealItem" }, boss, boss, c);
    applyEffect({ type: "stealItem" }, boss, boss, c);
    applyEffect({ type: "stealItem" }, boss, boss, c); // inventaire vide : rien
    expect(inv.count("potion_soin")).toBe(0);
    expect(boss.combat.stolenItems).toEqual([{ itemId: "potion_soin", qty: 2 }]);
    returnStolenItems(boss, c);
    expect(inv.count("potion_soin")).toBe(2);
    expect(boss.combat.stolenItems).toEqual([]);
  });
});
