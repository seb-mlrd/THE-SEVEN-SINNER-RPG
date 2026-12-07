import { describe, expect, it } from "vitest";
import { Db, defaultRawData, getDb } from "./db";
import { newGame } from "./GameState";
import { SaveManager, type StorageLike } from "./SaveManager";
import { buy, equipmentPool, sell, sellPrice, shopStock } from "./shop";
import type { ItemData } from "./types";

const db = getDb();

function memoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

const qtyInChest = (state: ReturnType<typeof newGame>, id: string) => state.hallChest.find((s) => s.itemId === id)?.qty ?? 0;

describe("boutique du hall", () => {
  it("propose les consommables des règles puis 3 équipements distincts", () => {
    const stock = shopStock(db, newGame(db, 1));
    expect(stock.filter((o) => o.kind === "consumable").map((o) => o.itemId)).toEqual(db.rules.shop.consumables);
    const equipment = stock.filter((o) => o.kind === "equipment");
    expect(equipment.length).toBe(db.rules.shop.equipmentOffers);
    expect(new Set(equipment.map((o) => o.itemId)).size).toBe(equipment.length);
    for (const o of equipment) expect(db.item(o.itemId).slot).toBeDefined();
    for (const o of stock) expect(o.price).toBe(db.item(o.itemId).price);
  });

  it("même seed et même passage au hall = même stock ; il change quand un run commence", () => {
    const a = newGame(db, 7);
    const b = newGame(db, 7);
    expect(shopStock(db, a)).toEqual(shopStock(db, b));
    const stocks = new Set<string>();
    for (let i = 0; i < 6; i++) {
      a.runsStarted = i;
      stocks.add(shopStock(db, a).map((o) => o.itemId).join(","));
    }
    expect(stocks.size).toBeGreaterThan(1);
  });

  it("acheter retire l'or et range l'objet au coffre", () => {
    const state = newGame(db, 1);
    state.gold = 100;
    const before = qtyInChest(state, "potion_soin");
    expect(buy(db, state, "potion_soin")).toEqual({ ok: true });
    expect(state.gold).toBe(100 - db.item("potion_soin").price!);
    expect(qtyInChest(state, "potion_soin")).toBe(before + 1);
  });

  it("refuse sans assez d'or, hors stock ou pendant un run", () => {
    const state = newGame(db, 1);
    state.gold = 5;
    expect(buy(db, state, "potion_soin")).toEqual({ ok: false, reason: "gold" });
    const notOffered = [...db.items.values()].find((i) => i.slot && !shopStock(db, state).some((o) => o.itemId === i.id))!;
    state.gold = 1000;
    expect(buy(db, state, notOffered.id)).toEqual({ ok: false, reason: "unavailable" });
    state.run = { seed: 1, dungeon: 1, currentNodeId: null, visited: [], heroes: {}, gold: 0 };
    expect(buy(db, state, "potion_soin")).toEqual({ ok: false, reason: "in_run" });
    expect(state.gold).toBe(1000);
  });

  it("un équipement ne s'achète qu'une fois par passage ; les consommables sans limite", () => {
    const state = newGame(db, 3);
    state.gold = 1000;
    const equipment = shopStock(db, state).find((o) => o.kind === "equipment")!;
    expect(buy(db, state, equipment.itemId).ok).toBe(true);
    expect(buy(db, state, equipment.itemId)).toEqual({ ok: false, reason: "sold_out" });
    expect(shopStock(db, state).find((o) => o.itemId === equipment.itemId)!.soldOut).toBe(true);
    for (let i = 0; i < 5; i++) expect(buy(db, state, "elixir_mana").ok).toBe(true);
    // Au passage suivant, le stock est retiré et plus rien n'est épuisé.
    state.runsStarted++;
    expect(shopStock(db, state).some((o) => o.soldOut)).toBe(false);
  });

  it("revendre rend une part du prix et retire l'objet du coffre", () => {
    const state = newGame(db, 1);
    state.gold = 0;
    const before = qtyInChest(state, "casque_fer");
    expect(sellPrice(db, "casque_fer")).toBe(Math.floor(db.item("casque_fer").price! * db.rules.shop.sellRatio));
    expect(sell(db, state, "casque_fer")).toBe(true);
    expect(state.gold).toBe(sellPrice(db, "casque_fer"));
    expect(qtyInChest(state, "casque_fer")).toBe(before - 1);
    expect(sell(db, state, "gantelets_acier")).toBe(false); // absent du coffre
  });

  it("les achats du passage survivent à la sauvegarde", () => {
    const state = newGame(db, 3);
    state.gold = 1000;
    const equipment = shopStock(db, state).find((o) => o.kind === "equipment")!;
    buy(db, state, equipment.itemId);
    const saves = new SaveManager(memoryStorage());
    saves.save(state);
    const loaded = saves.load(db)!;
    expect(shopStock(db, loaded)).toEqual(shopStock(db, state));
    expect(loaded.gold).toBe(state.gold);
  });

  it("le pool est le set de base au début, puis s'enrichit des objets dont le minDungeon est atteint", () => {
    const lame: ItemData = { id: "lame_test", name: "Lame d'essai", icon: "", slot: "weapon", maxStack: 1, modifiers: [], price: 90, minDungeon: 3 };
    const testDb = new Db({ ...defaultRawData, items: [...defaultRawData.items, lame] });
    const state = newGame(testDb, 1);
    expect(equipmentPool(testDb, state)).toEqual(testDb.rules.shop.baseEquipment);
    state.dungeon = 2;
    expect(equipmentPool(testDb, state)).not.toContain("lame_test");
    state.dungeon = 3;
    expect(equipmentPool(testDb, state)).toContain("lame_test");
    expect(equipmentPool(testDb, state).slice(0, testDb.rules.shop.baseEquipment.length)).toEqual(testDb.rules.shop.baseEquipment);
    // L'objet débloqué finit par sortir dans un arrivage.
    let seen = false;
    for (let run = 0; run < 40 && !seen; run++) {
      state.runsStarted = run;
      seen = shopStock(testDb, state).some((o) => o.itemId === "lame_test");
    }
    expect(seen).toBe(true);
  });

  it("refuse un minDungeon sur un objet qui n'est pas un équipement avec un prix", () => {
    const bad: ItemData = { id: "potion_test", name: "Potion d'essai", icon: "", maxStack: 3, modifiers: [], minDungeon: 2 };
    expect(() => new Db({ ...defaultRawData, items: [...defaultRawData.items, bad] })).toThrow(/minDungeon/);
  });
});
