import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import type { Effect } from "../types";
import { applyEffect } from "./effects";

const db = getDb();

function setup() {
  const heroes = ["gardien", "lame", "pretresse"].map((id, i) => new Character(db, { uid: `h${i}`, side: "hero", data: db.hero(id) }));
  const boss = new Character(db, { uid: "e0", side: "enemy", data: db.monster("boss_envie") });
  const cm = new CombatManager({ db, rng: new Rng(6), bus: new EventBus(), heroes, enemies: [boss] });
  cm.start();
  return { cm, heroes, boss };
}

const has = (u: Character, id: string) => u.combat.statuses.some((s) => s.dataId === id);
const mimic: Effect = { type: "mimic", otherwise: [{ type: "damage", damageType: "magic", scaling: "ap", ratio: 1 }] };

/** Joue jusqu'au prochain tour d'un héros qui peut lancer une compétence offensive sur le boss, et la lance. */
function heroStrikesBoss(cm: CombatManager, boss: Character): string {
  for (let i = 0; i < 20; i++) {
    if (cm.isPlayerTurn()) {
      const hero = cm.active!;
      const skillId = hero.skillIds.find((id) => cm.canUseSkill(hero, id) && cm.validTargets(hero, id).includes(boss));
      if (skillId) {
        cm.act({ type: "skill", skillId, targetId: boss.uid });
        return skillId;
      }
      cm.act({ type: "pass" });
    } else cm.playAiTurn();
  }
  throw new Error("aucun héros n'a pu frapper le boss");
}

describe("le Miroir (DESIGN.md § 8)", () => {
  it("prend les bienfaits d'un héros qu'il n'a pas déjà, avec leur durée restante", () => {
    const { cm, heroes, boss } = setup();
    applyEffect({ type: "applyStatus", statusId: "rage", turns: 3 }, heroes[1], heroes[1], cm.ctx);
    applyEffect({ type: "copyBuffs" }, boss, heroes[1], cm.ctx);
    const copy = boss.combat.statuses.find((s) => s.dataId === "rage");
    expect(copy?.turnsLeft).toBe(3);
    expect(has(heroes[1], "rage")).toBe(true); // le héros le garde
  });

  it("ne prend ni les maux, ni les provocations, ni ce qu'il porte déjà", () => {
    const { cm, heroes, boss } = setup();
    applyEffect({ type: "applyStatus", statusId: "poison", turns: 3, flat: 3 }, boss, heroes[0], cm.ctx);
    applyEffect({ type: "applyStatus", statusId: "provocation", turns: 2 }, heroes[0], heroes[0], cm.ctx);
    applyEffect({ type: "copyBuffs" }, boss, heroes[0], cm.ctx);
    expect(has(boss, "poison")).toBe(false);
    expect(has(boss, "provocation")).toBe(false);

    applyEffect({ type: "applyStatus", statusId: "rage", turns: 1 }, boss, boss, cm.ctx);
    applyEffect({ type: "applyStatus", statusId: "rage", turns: 4 }, heroes[0], heroes[0], cm.ctx);
    applyEffect({ type: "copyBuffs" }, boss, heroes[0], cm.ctx);
    expect(boss.combat.statuses.find((s) => s.dataId === "rage")?.turnsLeft).toBe(1);
  });

  it("au début de chaque round, il copie les bienfaits de l'équipe", () => {
    const { cm, heroes, boss } = setup();
    expect(has(boss, "reflet")).toBe(true);
    applyEffect({ type: "applyStatus", statusId: "rempart", turns: 5 }, heroes[0], heroes[0], cm.ctx);
    const round = cm.round;
    for (let i = 0; i < 20 && cm.round === round; i++) {
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
    expect(has(boss, "rempart")).toBe(true);
  });

  it("sans compétence reçue, son Reflet frappe de son éclat", () => {
    const { cm, heroes, boss } = setup();
    const hp = heroes[1].combat.hp;
    applyEffect(mimic, boss, heroes[1], cm.ctx);
    expect(heroes[1].combat.hp).toBeLessThan(hp);
  });

  it("retient la dernière compétence qu'un héros lui a lancée, et la rejoue", () => {
    const { cm, heroes, boss } = setup();
    const skillId = heroStrikesBoss(cm, boss);
    expect(boss.combat.lastSkillTaken).toBe(skillId);
    const mimicked: string[] = [];
    cm.ctx.bus.on("skill_mimicked", (e) => mimicked.push(e.skillId));
    applyEffect(mimic, boss, heroes[2], cm.ctx);
    expect(mimicked).toEqual([skillId]);
  });
});
