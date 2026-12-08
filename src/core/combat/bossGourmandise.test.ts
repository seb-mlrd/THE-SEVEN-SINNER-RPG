import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Inventory } from "../Inventory";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import { applyEffect, devouredSlot } from "./effects";
import { describeIntent } from "./intents";

const db = getDb();

function setup() {
  const heroes = ["gardien", "lame", "pretresse"].map((id, i) => new Character(db, { uid: `h${i}`, side: "hero", data: db.hero(id) }));
  const boss = new Character(db, { uid: "e0", side: "enemy", data: db.monster("boss_gourmandise") });
  const inventory = new Inventory();
  inventory.add(db.item("epee_rouillee"), 1); // un équipement : il ne se mange pas
  inventory.add(db.item("potion_soin"), 2);
  inventory.add(db.item("elixir_mana"), 1);
  const cm = new CombatManager({ db, rng: new Rng(4), bus: new EventBus(), heroes, enemies: [boss], inventory });
  return { cm, heroes, boss, inventory };
}

const stacks = (u: Character, id: string) => u.combat.statuses.find((s) => s.dataId === id)?.stacks ?? 0;

describe("l'Insatiable (DESIGN.md § 8)", () => {
  it("pose la Faim sur toute l'équipe ; la purification ne la retire pas", () => {
    const { cm, heroes } = setup();
    cm.start();
    for (const h of heroes) expect(stacks(h, "faim")).toBe(1);
    applyEffect({ type: "cleanse" }, heroes[0], heroes[0], cm.ctx);
    expect(stacks(heroes[0], "faim")).toBe(1);
  });

  it("aspire une part des soins reçus par un héros (healSiphon), et grandit à chaque fois", () => {
    const { cm, heroes, boss } = setup();
    cm.start();
    const hero = heroes[0];
    hero.combat.hp = 10;
    boss.combat.hp = 100;
    const percent = db.status("faim").healSiphon!.percent;
    const taken = Math.round((40 * percent) / 100);
    applyEffect({ type: "heal", flat: 40 }, hero, hero, cm.ctx);
    expect(hero.combat.hp).toBe(10 + 40 - taken);
    expect(boss.combat.hp).toBe(100 + taken);
    expect(stacks(boss, "gave")).toBe(1);
    applyEffect({ type: "heal", flat: 40 }, hero, hero, cm.ctx);
    expect(stacks(boss, "gave")).toBe(2);
  });

  it("dévore le consommable le plus cher, l'annonce, et ne le rend jamais", () => {
    const { cm, boss, inventory } = setup();
    cm.start();
    const slot = devouredSlot(cm.ctx)!;
    const target = inventory.slots[slot]!.itemId;
    expect(db.item(target).onUse).toBeDefined(); // jamais l'épée
    const info = describeIntent(cm, boss, { type: "skill", skillId: "engloutir", targetId: cm.heroes[0].uid }, cm.ctx, (uid) => cm.unit(uid));
    expect(info).toMatchObject({ kind: "steal", coveted: target, devours: true });
    const before = inventory.count(target);
    const gave = stacks(boss, "gave");
    applyEffect(db.skill("engloutir").effects.find((e) => e.type === "devourItem")!, boss, boss, cm.ctx);
    expect(inventory.count(target)).toBe(before - 1);
    expect(stacks(boss, "gave")).toBe(gave + 1);
    boss.combat.hp = 0;
    expect(boss.combat.stolenItems).toEqual([]); // rien à rendre à sa mort
  });

  it("sans plus rien à manger dans le sac, elle ne tente pas d'engloutir", () => {
    const { cm, boss, inventory } = setup();
    inventory.slots.forEach((s, i) => { if (s && db.item(s.itemId).onUse) inventory.remove(i, s.qty); });
    expect(devouredSlot(cm.ctx)).toBeNull();
    cm.start();
    for (let i = 0; i < 6 && cm.phase !== "END"; i++) {
      const intent = cm.intents().find((x) => x.unitId === boss.uid);
      if (intent) expect(intent.skillId).not.toBe("engloutir");
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
  });

  it("Gavé se cumule jusqu'à 6 piles et fait grandir ses statistiques", () => {
    const { cm, boss } = setup();
    const ad = boss.getStat("ad");
    for (let i = 0; i < 8; i++) applyEffect({ type: "applyStatus", statusId: "gave", turns: 1 }, boss, boss, cm.ctx);
    expect(stacks(boss, "gave")).toBe(6);
    const perStack = db.status("gave").modifiers!.find((m) => m.stat === "ad")!.value;
    expect(boss.getStat("ad")).toBe(Math.round(ad * (1 + (6 * perStack) / 100)));
  });
});
