import { describe, expect, it } from "vitest";
import { Character, canEquip } from "./Character";
import { getDb } from "./db";

const db = getDb();
const hero = (id = "gardien") => new Character(db, { uid: "h1", side: "hero", data: db.hero(id) });

describe("Character", () => {
  it("démarre avec PV et mana au maximum", () => {
    const c = hero();
    expect(c.combat.hp).toBe(60);
    expect(c.combat.mana).toBe(20);
    expect(c.alive).toBe(true);
  });

  it("getStat cumule équipement puis statuts de type modifier", () => {
    const c = hero("lame"); // ad 14
    c.equip(db.item("epee_rouillee"), "weapon"); // +3
    c.equip(db.item("gantelets_acier"), "arm1"); // +2
    expect(c.getStat("ad")).toBe(19);
    c.combat.statuses.push({ dataId: "rage", turnsLeft: 2, stacks: 1, power: 0, sourceId: "h1" }); // +30 %
    expect(c.getStat("ad")).toBe(Math.round(19 * 1.3));
  });

  it("un objet arm va dans arm1 ou arm2, pas ailleurs", () => {
    const arm = db.item("bracelet_runique");
    expect(canEquip(arm, "arm1")).toBe(true);
    expect(canEquip(arm, "arm2")).toBe(true);
    expect(canEquip(arm, "helmet")).toBe(false);
    const c = hero();
    c.equip(arm, "arm1");
    c.equip(db.item("gantelets_acier"), "arm2");
    expect(c.equipment.arm1).toBe("bracelet_runique");
    expect(c.equipment.arm2).toBe("gantelets_acier");
    expect(() => c.equip(db.item("casque_fer"), "arm1")).toThrow();
    expect(() => c.equip(db.item("potion_soin"), "weapon")).toThrow();
  });

  it("equip renvoie l'objet remplacé, unequip l'objet retiré", () => {
    const c = hero();
    expect(c.equip(db.item("epee_rouillee"), "weapon")).toBeNull();
    expect(c.equip(db.item("baton_ossements"), "weapon")).toBe("epee_rouillee");
    expect(c.unequip("weapon")).toBe("baton_ossements");
    expect(c.unequip("weapon")).toBeNull();
  });

  it("retirer un bonus de PV max ramène les PV au nouveau maximum", () => {
    const c = hero();
    c.equip(db.item("plastron_cuir"), "chest"); // +10 PV max
    c.combat.hp = c.getStat("maxHp");
    expect(c.combat.hp).toBe(70);
    c.unequip("chest");
    expect(c.combat.hp).toBe(60);
  });
});
