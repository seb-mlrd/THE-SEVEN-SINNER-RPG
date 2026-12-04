import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Rng } from "../rng";
import { addStatus, cleanse, isStunned, tickStatuses } from "./statuses";

const db = getDb();
const ctx = () => ({ db, rng: new Rng(1), bus: new EventBus() });
const unit = (heroId = "gardien") => new Character(db, { uid: "u", side: "hero", data: db.hero(heroId) });

describe("statuts", () => {
  it("un statut cumulable s'additionne jusqu'à maxStacks et sa durée repart", () => {
    const c = unit();
    const x = ctx();
    const poison = db.status("poison"); // maxStacks 3
    addStatus(c, poison, 3, 4, "src", x);
    c.combat.statuses[0].turnsLeft = 1;
    addStatus(c, poison, 3, 4, "src", x);
    expect(c.combat.statuses).toHaveLength(1);
    expect(c.combat.statuses[0]).toMatchObject({ stacks: 2, turnsLeft: 3 });
    addStatus(c, poison, 3, 4, "src", x);
    addStatus(c, poison, 3, 4, "src", x);
    expect(c.combat.statuses[0].stacks).toBe(3);
  });

  it("un statut non cumulable remplace l'ancien et sa durée repart", () => {
    const c = unit();
    const x = ctx();
    addStatus(c, db.status("regeneration"), 3, 5, "a", x);
    c.combat.statuses[0].turnsLeft = 1;
    addStatus(c, db.status("regeneration"), 3, 8, "b", x);
    expect(c.combat.statuses).toEqual([{ dataId: "regeneration", turnsLeft: 3, stacks: 1, power: 8, sourceId: "b" }]);
  });

  it("dot : dégâts = puissance × piles réduits par la résistance, puis décompte et expiration", () => {
    const c = unit("arcaniste"); // magicRes 12, 30 PV
    const x = ctx();
    const dmg: number[] = [];
    x.bus.on("damage", (e) => dmg.push(e.amount));
    addStatus(c, db.status("poison"), 2, 5, "src", x);
    addStatus(c, db.status("poison"), 2, 5, "src", x); // 2 piles
    tickStatuses(c, x);
    expect(dmg).toEqual([Math.round((10 * 100) / 112)]); // 9
    expect(c.combat.statuses[0].turnsLeft).toBe(1);
    tickStatuses(c, x);
    expect(c.combat.statuses).toEqual([]);
    expect(c.combat.hp).toBe(30 - 2 * 9);
  });

  it("hot : soigne sans dépasser les PV max", () => {
    const c = unit();
    c.combat.hp = 55;
    const x = ctx();
    addStatus(c, db.status("regeneration"), 2, 10, "src", x);
    tickStatuses(c, x);
    expect(c.combat.hp).toBe(60);
  });

  it("étourdissement d'un tour : le tour est passé puis le statut disparaît", () => {
    const c = unit();
    const x = ctx();
    addStatus(c, db.status("etourdissement"), 1, 0, "src", x);
    expect(isStunned(c, x)).toBe(true);
    expect(tickStatuses(c, x).skipTurn).toBe(true);
    expect(isStunned(c, x)).toBe(false);
    expect(tickStatuses(c, x).skipTurn).toBe(false);
  });

  it("un modifier change les stats tant qu'il est actif", () => {
    const c = unit("lame");
    const x = ctx();
    addStatus(c, db.status("rage"), 1, 0, "src", x);
    expect(c.getStat("ad")).toBe(Math.round(14 * 1.3));
    tickStatuses(c, x);
    expect(c.getStat("ad")).toBe(14);
  });

  it("cleanse ne retire que les statuts néfastes", () => {
    const c = unit();
    const x = ctx();
    addStatus(c, db.status("poison"), 3, 2, "s", x);
    addStatus(c, db.status("etourdissement"), 1, 0, "s", x);
    addStatus(c, db.status("rage"), 3, 0, "s", x);
    cleanse(c, x);
    expect(c.combat.statuses.map((s) => s.dataId)).toEqual(["rage"]);
  });
});
