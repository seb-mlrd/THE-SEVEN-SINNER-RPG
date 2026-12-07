import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Inventory } from "../Inventory";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import { applyEffect, covetedSlot } from "./effects";
import { describeIntent } from "./intents";

const db = getDb();

function setup(enemyIds = ["boss_avarice"]) {
  const heroes = ["gardien", "lame", "pretresse"].map((id, i) => new Character(db, { uid: `h${i}`, side: "hero", data: db.hero(id) }));
  const enemies = enemyIds.map((id, i) => new Character(db, { uid: `e${i}`, side: "enemy", data: db.monster(id) }));
  const inventory = new Inventory();
  inventory.add(db.item("potion_soin"), 2);
  inventory.add(db.item("epee_rouillee"), 1);
  const bus = new EventBus();
  const cm = new CombatManager({ db, rng: new Rng(2), bus, heroes, enemies, inventory });
  return { cm, bus, heroes, enemies, inventory };
}

describe("le Thésaurier revu (DESIGN.md § 8)", () => {
  it("le vol prend l'objet le plus cher du sac, celui qu'il annonce", () => {
    const { cm, enemies, inventory } = setup();
    expect(covetedSlot(cm.ctx)).toBe(1); // l'épée (45 or) plutôt que les potions (20 or)
    applyEffect({ type: "stealItem" }, enemies[0], enemies[0], cm.ctx);
    expect(inventory.count("epee_rouillee")).toBe(0);
    expect(enemies[0].combat.stolenItems).toEqual([{ itemId: "epee_rouillee", qty: 1 }]);
  });

  it("l'intention de vol annonce l'objet convoité", () => {
    const { cm, enemies } = setup();
    cm.start();
    const steal = cm.ctx.db.skill("main_avide");
    expect(steal.effects.some((e) => e.type === "stealItem")).toBe(true);
    const info = describeIntent(cm, enemies[0], { type: "skill", skillId: "main_avide", targetId: cm.heroes[0].uid }, cm.ctx, (uid) => cm.unit(uid));
    expect(info.kind).toBe("steal");
    expect(info.coveted).toBe("epee_rouillee");
    expect(db.monster("boss_avarice").onTurnStart ?? []).toEqual([]); // plus de vol sans prévenir
  });

  it("sous 50 % de PV, il appelle 2 Gobelins, une seule fois", () => {
    const { cm, bus, enemies } = setup();
    const summoned: string[] = [];
    bus.on("unit_summoned", (e) => summoned.push(e.unitId));
    cm.start();
    const boss = enemies[0];
    boss.combat.hp = Math.floor(boss.getStat("maxHp") * 0.49);
    for (let i = 0; i < 10 && summoned.length === 0 && cm.phase !== "END"; i++) {
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
    expect(summoned).toHaveLength(2);
    expect(cm.enemies.map((u) => u.data.id)).toEqual(["boss_avarice", "gobelin_thesauriseur", "gobelin_thesauriseur"]);
    boss.combat.hp = Math.floor(boss.getStat("maxHp") * 0.3);
    for (let i = 0; i < 6 && cm.phase !== "END"; i++) {
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
    expect(summoned).toHaveLength(2);
  });

  it("les renforts ne dépassent pas 4 ennemis", () => {
    const { cm, enemies } = setup(["boss_avarice", "percepteur_os", "percepteur_os"]);
    applyEffect({ type: "summon", monsterId: "gobelin_thesauriseur", count: 2 }, enemies[0], enemies[0], cm.ctx);
    expect(cm.enemies).toHaveLength(4);
    expect(cm.unit(cm.enemies[3].uid)).toBe(cm.enemies[3]);
  });

  it("un renfort agit au round suivant et compte dans la victoire", () => {
    const { cm, enemies } = setup(["percepteur_os"]);
    cm.start();
    applyEffect({ type: "summon", monsterId: "gobelin_thesauriseur", count: 1 }, enemies[0], enemies[0], cm.ctx);
    enemies[0].combat.hp = 0;
    for (let i = 0; i < 3 && cm.phase !== "END"; i++) {
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
    expect(cm.result).not.toBe("victory"); // le Gobelin est encore debout
    expect(cm.enemies.map((u) => u.data.id)).toEqual(["gobelin_thesauriseur"]);
  });
});
