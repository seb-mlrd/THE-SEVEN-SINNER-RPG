import { describe, expect, it } from "vitest";
import { Character } from "./Character";
import { getDb } from "./db";
import { EventBus } from "./events";
import { INVENTORY_SIZE, Inventory } from "./Inventory";
import { Rng } from "./rng";

const db = getDb();
const potion = db.item("potion_soin"); // maxStack 3
const sword = db.item("epee_rouillee"); // maxStack 1

describe("Inventory", () => {
  it("a 8 cases vides", () => {
    const inv = new Inventory();
    expect(inv.slots).toHaveLength(INVENTORY_SIZE);
    expect(INVENTORY_SIZE).toBe(8);
    expect(inv.isFull()).toBe(false);
  });

  it("empile jusqu'à maxStack par case, puis occupe une nouvelle case", () => {
    const inv = new Inventory();
    expect(inv.add(potion, 2)).toBe(0);
    expect(inv.add(potion, 2)).toBe(0);
    expect(inv.slots[0]).toEqual({ itemId: "potion_soin", qty: 3 });
    expect(inv.slots[1]).toEqual({ itemId: "potion_soin", qty: 1 });
    expect(inv.count("potion_soin")).toBe(4);
  });

  it("un équipement prend une case entière", () => {
    const inv = new Inventory();
    inv.add(sword, 2);
    expect(inv.slots[0]).toEqual({ itemId: "epee_rouillee", qty: 1 });
    expect(inv.slots[1]).toEqual({ itemId: "epee_rouillee", qty: 1 });
  });

  it("add() renvoie ce qui déborde quand c'est plein", () => {
    const inv = new Inventory();
    expect(inv.add(sword, 7)).toBe(0);
    expect(inv.add(potion, 5)).toBe(2); // 1 case libre × 3
    expect(inv.isFull()).toBe(true);
    expect(inv.add(sword, 1)).toBe(1);
    // une pile incomplète accepte encore des objets même si l'inventaire est "plein"
    inv.remove(7, 1);
    expect(inv.add(potion, 1)).toBe(0);
  });

  it("remove() retire une quantité et vide la case à 0", () => {
    const inv = new Inventory();
    inv.add(potion, 3);
    expect(inv.remove(0, 2)).toEqual({ itemId: "potion_soin", qty: 2 });
    expect(inv.slots[0]?.qty).toBe(1);
    expect(inv.remove(0)).toEqual({ itemId: "potion_soin", qty: 1 });
    expect(inv.slots[0]).toBeNull();
    expect(inv.remove(0)).toBeNull();
  });

  it("replace() renvoie l'ancien contenu", () => {
    const inv = new Inventory();
    inv.add(potion, 2);
    expect(inv.replace(0, sword, 1)).toEqual({ itemId: "potion_soin", qty: 2 });
    expect(inv.slots[0]).toEqual({ itemId: "epee_rouillee", qty: 1 });
  });

  it("use() applique onUse sur la cible et consomme une potion", () => {
    const inv = new Inventory();
    inv.add(potion, 2);
    const user = new Character(db, { uid: "a", side: "hero", data: db.hero("pretresse") });
    const target = new Character(db, { uid: "b", side: "hero", data: db.hero("gardien"), combat: { hp: 20 } });
    const bus = new EventBus();
    const heals: number[] = [];
    bus.on("heal", (e) => heals.push(e.amount));
    const ok = inv.use(0, user, target, { db, rng: new Rng(1), bus, inventory: inv });
    expect(ok).toBe(true);
    expect(target.combat.hp).toBe(45);
    expect(heals).toEqual([25]);
    expect(inv.slots[0]?.qty).toBe(1);
  });

  it("use() refuse un équipement ou une case vide", () => {
    const inv = new Inventory();
    inv.add(sword, 1);
    const c = new Character(db, { uid: "a", side: "hero", data: db.hero("gardien") });
    const ctx = { db, rng: new Rng(1), bus: new EventBus(), inventory: inv };
    expect(inv.use(0, c, c, ctx)).toBe(false);
    expect(inv.use(5, c, c, ctx)).toBe(false);
    expect(inv.slots[0]).not.toBeNull();
  });
});
