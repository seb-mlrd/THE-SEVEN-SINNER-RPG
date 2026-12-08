import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import { applyEffect } from "./effects";

const db = getDb();

function setup() {
  const heroes = ["gardien", "lame", "pretresse"].map((id, i) => new Character(db, { uid: `h${i}`, side: "hero", data: db.hero(id) }));
  const boss = new Character(db, { uid: "e0", side: "enemy", data: db.monster("boss_luxure") });
  const cm = new CombatManager({ db, rng: new Rng(6), bus: new EventBus(), heroes, enemies: [boss] });
  cm.start();
  return { cm, heroes, boss };
}

const charm = (cm: CombatManager, boss: Character, hero: Character, turns = 2) =>
  applyEffect({ type: "applyStatus", statusId: "charme", turns }, boss, hero, cm.ctx);

/** Une compétence du héros qui vise l'autre camp (ou, charmé, le sien). */
const attackOf = (h: Character) => h.skillIds.find((id) => db.skill(id).targets.side === "enemy")!;

/** Joue jusqu'au début du prochain tour de `unit` (les autres passent ou jouent l'IA). */
function untilTurnOf(cm: CombatManager, unit: Character): void {
  for (let i = 0; i < 40 && cm.phase !== "END"; i++) {
    if (cm.active === unit && cm.phase === "AWAIT_ACTION") return;
    if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
  }
  throw new Error(`le tour de ${unit.uid} n'est pas venu`);
}

describe("la Charmeresse (DESIGN.md § 8)", () => {
  it("un héros charmé vise ses alliés, et les ennemis ne le visent plus", () => {
    const { cm, heroes, boss } = setup();
    charm(cm, boss, heroes[1]);
    const targets = cm.validTargets(heroes[1], attackOf(heroes[1]));
    expect(targets).not.toContain(boss);
    expect(targets).not.toContain(heroes[1]);
    expect(targets.every((t) => t.side === "hero")).toBe(true);
    expect(cm.validTargets(boss, "caresse_d_epines")).not.toContain(heroes[1]);
    expect(cm.validTargets(heroes[0], attackOf(heroes[0]))).toEqual([boss]);
  });

  it("un héros charmé soigne l'ennemi", () => {
    const { cm, heroes, boss } = setup();
    const heal = heroes[2].skillIds.find((id) => db.skill(id).targets.side === "ally" && db.skill(id).effects.some((e) => e.type === "heal"))!;
    charm(cm, boss, heroes[2]);
    expect(cm.validTargets(heroes[2], heal)).toEqual([boss]);
  });

  it("son tour est joué par l'IA, pendant 2 tours, puis il revient au joueur", () => {
    const { cm, heroes, boss } = setup();
    charm(cm, boss, heroes[1], 2);
    for (let turn = 0; turn < 2; turn++) {
      untilTurnOf(cm, heroes[1]);
      expect(cm.isPlayerTurn()).toBe(false);
      cm.playAiTurn();
    }
    untilTurnOf(cm, heroes[1]);
    expect(cm.isPlayerTurn()).toBe(true);
  });

  it("une purification le libère", () => {
    const { cm, heroes, boss } = setup();
    charm(cm, boss, heroes[1]);
    expect(cm.isCharmed(heroes[1])).toBe(true);
    applyEffect({ type: "cleanse" }, heroes[2], heroes[1], cm.ctx);
    expect(cm.isCharmed(heroes[1])).toBe(false);
  });
});
