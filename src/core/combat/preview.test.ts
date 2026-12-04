import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";

const db = getDb();

function setup(heroIds: string[], monsterIds: string[]) {
  const heroes = heroIds.map((id, i) => new Character(db, { uid: `h${i + 1}`, side: "hero", data: db.hero(id) }));
  const enemies = monsterIds.map((id, i) => new Character(db, { uid: `e${i + 1}`, side: "enemy", data: db.monster(id) }));
  return { cm: new CombatManager({ db, rng: new Rng(1), bus: new EventBus(), heroes, enemies }), heroes, enemies };
}

describe("previewSkill", () => {
  it("les dégâts estimés sont ceux réellement infligés, cible par cible", () => {
    const { cm, heroes, enemies } = setup(["lame"], ["mimique", "gobelin_thesauriseur"]);
    const p = cm.previewSkill(heroes[0], "taillade");
    // Taillade : 1,0 × AD, réduit par la défense de chaque cible
    const expected = enemies.map((e) => Math.max(1, Math.round((heroes[0].getStat("ad") * 100) / (100 + e.getStat("defense")))));
    expect(p.damage).toEqual({ min: Math.min(...expected), max: Math.max(...expected), damageTypes: ["physical"] });
    expect(p.estimatedOn).toEqual(enemies);
  });

  it("soins, statuts et purification", () => {
    const { cm, heroes } = setup(["gardien", "lame", "pretresse"], ["gobelin_thesauriseur"]);
    const priest = heroes[2];
    expect(cm.previewSkill(priest, "priere_soin").heal).toBe(Math.round(priest.getStat("ap") * 1.2));
    const purif = cm.previewSkill(priest, "purification");
    expect(purif.cleanse).toBe(true);
    expect(purif.damage).toBeNull();
    const entaille = cm.previewSkill(heroes[1], "entaille");
    expect(entaille.statuses).toEqual([{ statusId: "saignement", turns: 3, chance: 1, power: Math.round(heroes[1].getStat("ad") * 0.3) }]);
  });

  it("donne une estimation même quand aucune cible n'est valide", () => {
    const { cm, heroes, enemies } = setup(["lame"], ["gobelin_thesauriseur"]);
    // Couteau lancé vise les positions 2 à 4 : un seul ennemi, en position 1, donc aucune cible valide.
    const p = cm.previewSkill(heroes[0], "couteau_lance");
    expect(p.estimatedOn).toEqual(enemies);
    expect(p.damage).not.toBeNull();
  });
});
