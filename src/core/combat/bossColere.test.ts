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
  const boss = new Character(db, { uid: "e0", side: "enemy", data: db.monster("boss_colere") });
  const cm = new CombatManager({ db, rng: new Rng(6), bus: new EventBus(), heroes, enemies: [boss] });
  cm.start();
  return { cm, heroes, boss };
}

const stacks = (u: Character, id: string) => u.combat.statuses.find((s) => s.dataId === id)?.stacks ?? 0;
const hit = { type: "damage", damageType: "physical", scaling: "ad", ratio: 1 } as const;

describe("le Furieux (DESIGN.md § 8)", () => {
  it("chaque coup reçu l'enrage : une pile de Colère montante et plus d'attaque", () => {
    const { cm, heroes, boss } = setup();
    expect(stacks(boss, "fureur")).toBe(1);
    const ad = boss.getStat("ad");
    applyEffect(hit, heroes[1], boss, cm.ctx);
    applyEffect(hit, heroes[1], boss, cm.ctx);
    expect(stacks(boss, "colere_montante")).toBe(2);
    const perStack = db.status("colere_montante").modifiers![0].value;
    expect(boss.getStat("ad")).toBe(Math.round(ad * (1 + (2 * perStack) / 100)));
  });

  it("plafonne à 8 piles", () => {
    const { cm, heroes, boss } = setup();
    for (let i = 0; i < 12; i++) applyEffect({ ...hit, ratio: 0.1 }, heroes[1], boss, cm.ctx);
    expect(stacks(boss, "colere_montante")).toBe(db.status("colere_montante").maxStacks);
  });

  it("les dégâts sur la durée (brûlure) ne l'enragent pas", () => {
    const { cm, heroes, boss } = setup();
    applyEffect({ type: "applyStatus", statusId: "brulure", turns: 3, flat: 5 }, heroes[2], boss, cm.ctx);
    expect(stacks(boss, "colere_montante")).toBe(0); // poser un statut n'est pas un coup
    for (let i = 0; i < 6 && cm.phase !== "END"; i++) {
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
    expect(stacks(boss, "colere_montante")).toBe(0); // la brûlure l'a touché, sans l'enrager
  });
});
