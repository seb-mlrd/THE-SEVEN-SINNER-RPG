import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import {
  defaultSlotFor, equipFromChest, equipPreview, heroCharacter, moveChestToRun, moveRunToChest, newGame, swapPartyPositions, togglePartyMember, unequipToChest, addHero,
} from "./GameState";

const db = getDb();

describe("GameState", () => {
  it("nouvelle partie selon rules.start", () => {
    const s = newGame(db, 123);
    expect(s.heroes.map((h) => h.heroId)).toEqual(db.rules.start.heroes);
    expect(s.party).toEqual(s.heroes.map((h) => h.uid));
    expect(s.dungeon).toBe(1);
    expect(s.runInventory).toHaveLength(8);
    expect(s.runInventory[0]).toEqual({ itemId: "potion_soin", qty: 3 });
    expect(s.run).toBeNull();
  });

  it("équiper depuis le coffre, l'objet remplacé y retourne", () => {
    const s = newGame(db, 1);
    const uid = s.party[1];
    expect(equipFromChest(db, s, uid, "epee_rouillee", "weapon")).toBe(true);
    expect(heroCharacter(db, s, uid).getStat("ad")).toBe(17);
    expect(s.hallChest.find((x) => x.itemId === "epee_rouillee")).toBeUndefined();
    expect(equipFromChest(db, s, uid, "casque_fer", "weapon")).toBe(false); // mauvais emplacement
    expect(unequipToChest(db, s, uid, "weapon")).toBe(true);
    expect(s.hallChest.find((x) => x.itemId === "epee_rouillee")?.qty).toBe(1);
    expect(equipFromChest(db, s, uid, "ecu_chene", "shield")).toBe(false); // absent du coffre
  });

  it("equipPreview : stats avant/après sans modifier l'état", () => {
    const s = newGame(db, 1);
    const uid = s.party[1];
    const before = JSON.stringify(s);
    const p = equipPreview(db, s, uid, "epee_rouillee");
    expect(p?.slot).toBe("weapon");
    expect(p?.replaced).toBeNull();
    const ad = heroCharacter(db, s, uid).getStat("ad");
    expect(p?.changes).toEqual([{ stat: "ad", before: ad, after: ad + 3 }]);
    expect(JSON.stringify(s)).toBe(before);
    expect(equipPreview(db, s, uid, "potion_soin")).toBeNull();
    equipFromChest(db, s, uid, "epee_rouillee", "weapon");
    expect(equipPreview(db, s, uid, "epee_rouillee")).toMatchObject({ replaced: "epee_rouillee", changes: [] });
  });

  it("defaultSlotFor choisit un emplacement de bras libre", () => {
    const s = newGame(db, 1);
    const hero = s.heroes[0];
    expect(defaultSlotFor(db, hero, "bracelet_runique")).toBe("arm1");
    hero.equipment.arm1 = "gantelets_acier";
    expect(defaultSlotFor(db, hero, "bracelet_runique")).toBe("arm2");
    expect(defaultSlotFor(db, hero, "potion_soin")).toBeNull();
  });

  it("coffre ↔ inventaire de run", () => {
    const s = newGame(db, 1);
    expect(moveChestToRun(db, s, "potion_soin", 5)).toBe(2);
    expect(s.hallChest.find((x) => x.itemId === "potion_soin")).toBeUndefined();
    expect(moveRunToChest(s, 0)).toBe(true);
    expect(s.hallChest.find((x) => x.itemId === "potion_soin")?.qty).toBe(3);
    expect(moveRunToChest(s, 7)).toBe(false);
  });

  it("ordre et composition de l'équipe", () => {
    const s = newGame(db, 1);
    const [a, b] = s.party;
    expect(swapPartyPositions(s, 0, 1)).toBe(true);
    expect(s.party.slice(0, 2)).toEqual([b, a]);
    addHero(db, s, "arcaniste");
    const extra = addHero(db, s, "lame");
    expect(s.party).toHaveLength(4);
    expect(togglePartyMember(s, extra.uid)).toBe(false); // équipe pleine
    expect(togglePartyMember(s, a)).toBe(true);
    expect(togglePartyMember(s, extra.uid)).toBe(true);
    expect(s.party).toContain(extra.uid);
  });
});
