import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import { applyEffect } from "./effects";
import { chooseAiAction } from "./ai";

const db = getDb();

function setup(enemyIds = ["boss_orgueil"]) {
  const heroes = ["gardien", "lame", "pretresse"].map((id, i) => new Character(db, { uid: `h${i}`, side: "hero", data: db.hero(id) }));
  const enemies = enemyIds.map((id, i) => new Character(db, { uid: `e${i}`, side: "enemy", data: db.monster(id) }));
  const bus = new EventBus();
  const cm = new CombatManager({ db, rng: new Rng(5), bus, heroes, enemies });
  return { cm, bus, heroes, boss: enemies[0] };
}

const has = (u: Character, id: string) => u.combat.statuses.some((s) => s.dataId === id);

/** Joue jusqu'au début du round suivant ; `heroAct` décide de l'action de chaque héros. */
function playRound(cm: CombatManager, heroAct: (hero: Character) => void): void {
  const round = cm.round;
  for (let i = 0; i < 20 && cm.round === round && cm.phase !== "END"; i++) {
    if (cm.isPlayerTurn()) heroAct(cm.active!); else cm.playAiTurn();
  }
}

describe("le Couronné (DESIGN.md § 8)", () => {
  it("au round suivant, marque le héros qui a fait le plus de dégâts", () => {
    const { cm, heroes, boss } = setup();
    cm.start();
    expect(heroes.some((h) => has(h, "marque"))).toBe(false); // round 1 : personne n'a encore frappé
    // Seule la Lame frappe pendant le round 1.
    playRound(cm, (hero) => {
      if (hero.data.id === "lame") applyEffect({ type: "damage", damageType: "physical", scaling: "ad", ratio: 1 }, hero, boss, cm.ctx);
      cm.act({ type: "pass" });
    });
    expect(cm.round).toBe(2);
    const lame = heroes.find((h) => h.data.id === "lame")!;
    expect(has(lame, "marque")).toBe(true);
    expect(heroes.filter((h) => has(h, "marque"))).toHaveLength(1);
  });

  it("riposte contre un héros marqué qui le frappe, pas contre les autres", () => {
    const { cm, bus, heroes, boss } = setup();
    cm.start();
    expect(has(boss, "superbe")).toBe(true);
    const ripostes: string[] = [];
    bus.on("riposte", (e) => ripostes.push(e.targetId));
    const [gardien, lame] = heroes;
    const hit = { type: "damage", damageType: "physical", scaling: "ad", ratio: 1 } as const;
    applyEffect(hit, gardien, boss, cm.ctx);
    expect(ripostes).toEqual([]);
    applyEffect({ type: "applyStatus", statusId: "marque", turns: 2 }, boss, lame, cm.ctx);
    const hp = lame.combat.hp;
    applyEffect(hit, lame, boss, cm.ctx);
    expect(ripostes).toEqual([lame.uid]);
    expect(lame.combat.hp).toBeLessThan(hp);
  });

  it("les ennemis visent la cible marquée en priorité", () => {
    const { cm, heroes } = setup(["duelliste_dechu"]);
    cm.start();
    const gardien = heroes[0];
    gardien.combat.hp = gardien.getStat("maxHp"); // plein de PV : sans marque, l'IA viserait un autre
    heroes[1].combat.hp = 5;
    applyEffect({ type: "applyStatus", statusId: "marque", turns: 2 }, gardien, gardien, cm.ctx);
    const duelliste = cm.enemies[0];
    for (let i = 0; i < 10; i++) {
      const action = chooseAiAction(cm, duelliste, cm.ctx);
      expect(action).toMatchObject({ type: "skill", targetId: gardien.uid });
    }
  });

  it("une riposte ne déclenche pas d'autre riposte", () => {
    const { cm, bus, heroes, boss } = setup();
    cm.start();
    const lame = heroes[1];
    applyEffect({ type: "applyStatus", statusId: "marque", turns: 2 }, boss, lame, cm.ctx);
    applyEffect({ type: "applyStatus", statusId: "superbe", turns: 1 }, lame, lame, cm.ctx); // même règle côté héros
    applyEffect({ type: "applyStatus", statusId: "marque", turns: 2 }, lame, boss, cm.ctx);
    let count = 0;
    bus.on("riposte", () => count++);
    applyEffect({ type: "damage", damageType: "physical", scaling: "ad", ratio: 1 }, lame, boss, cm.ctx);
    expect(count).toBe(1);
  });
});
