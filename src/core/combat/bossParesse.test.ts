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
  const enemies = [new Character(db, { uid: "e0", side: "enemy", data: db.monster("boss_paresse") })];
  const bus = new EventBus();
  const cm = new CombatManager({ db, rng: new Rng(3), bus, heroes, enemies });
  return { cm, heroes, boss: enemies[0] };
}

const has = (u: Character, id: string) => u.combat.statuses.some((s) => s.dataId === id);

describe("la Torpeur (DESIGN.md § 8)", () => {
  it("ralentit toute l'équipe de 30 % dès le début du combat", () => {
    const { cm, heroes } = setup();
    const before = heroes.map((h) => h.getStat("speed"));
    cm.start();
    for (const h of heroes) expect(has(h, "torpeur")).toBe(true);
    heroes.forEach((h, i) => expect(h.getStat("speed")).toBe(Math.round(before[i] * 0.7)));
  });

  it("la Torpeur ne s'écoule pas et ne se purifie pas", () => {
    const { cm, heroes } = setup();
    cm.start();
    for (let i = 0; i < 12 && cm.phase !== "END"; i++) {
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
    const alive = heroes.filter((h) => h.alive);
    expect(alive.length).toBeGreaterThan(0);
    for (const h of alive) expect(has(h, "torpeur")).toBe(true);
    applyEffect({ type: "cleanse" }, alive[0], alive[0], cm.ctx);
    expect(has(alive[0], "torpeur")).toBe(true);
  });

  it("passer son tour éveille le héros : Éveil et mana", () => {
    const { cm } = setup();
    cm.start();
    while (!cm.isPlayerTurn()) cm.playAiTurn();
    const hero = cm.active!;
    hero.combat.mana = 0;
    const ad = hero.getStat("ad");
    cm.act({ type: "pass" });
    expect(has(hero, "eveil")).toBe(true);
    expect(hero.combat.mana).toBe(Math.min(10, hero.getStat("maxMana")));
    expect(hero.getStat("ad")).toBe(Math.round(ad * 1.5));
  });

  it("sans Torpeur, passer ne donne rien", () => {
    const heroes = [new Character(db, { uid: "h0", side: "hero", data: db.hero("lame") })];
    const enemies = [new Character(db, { uid: "e0", side: "enemy", data: db.monster("somnambule") })];
    const cm = new CombatManager({ db, rng: new Rng(1), bus: new EventBus(), heroes, enemies });
    cm.start();
    while (!cm.isPlayerTurn()) cm.playAiTurn();
    cm.act({ type: "pass" });
    expect(heroes[0].combat.statuses.some((s) => s.dataId === "eveil")).toBe(false);
  });

  it("sous 50 % de PV, elle se rendort : régénération et rempart, une seule fois", () => {
    const { cm, boss } = setup();
    cm.start();
    boss.combat.hp = Math.floor(boss.getStat("maxHp") * 0.49);
    for (let i = 0; i < 8 && !has(boss, "regeneration") && cm.phase !== "END"; i++) {
      if (cm.isPlayerTurn()) cm.act({ type: "pass" }); else cm.playAiTurn();
    }
    expect(has(boss, "regeneration")).toBe(true);
    expect(has(boss, "rempart")).toBe(true);
  });
});
