import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus, type GameEvents } from "../events";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import type { EffectContext } from "./context";
import { displace, displacedIndex } from "./displace";
import { canUseSkill } from "./targeting";

const db = getDb();

function units(side: "hero" | "enemy", ids: string[]): Character[] {
  return ids.map((id, i) => new Character(db, { uid: `${side[0]}${i + 1}_${id}`, side, data: side === "hero" ? db.hero(id) : db.monster(id) }));
}

function context() {
  const heroes = units("hero", ["gardien", "lame", "pretresse"]);
  const enemies = units("enemy", ["mimique", "gobelin_thesauriseur", "percepteur_os"]);
  const bus = new EventBus();
  const events: { displaced: GameEvents["unit_displaced"][]; resisted: string[]; positions: number } = { displaced: [], resisted: [], positions: 0 };
  bus.on("unit_displaced", (e) => events.displaced.push(e));
  bus.on("displace_resisted", (e) => events.resisted.push(e.targetId));
  bus.on("positions_changed", () => events.positions++);
  const lines = { heroes, enemies };
  const ctx: EffectContext = { db, rng: new Rng(1), bus, lines };
  return { heroes, enemies, ctx, events, lines };
}

const ids = (cs: Character[]) => cs.map((c) => c.data.id);

describe("déplacements", () => {
  it("displacedIndex : push recule, pull avance, sans sortir de la ligne", () => {
    expect(displacedIndex(0, { type: "push", distance: 1 }, 4)).toBe(1);
    expect(displacedIndex(2, { type: "push", distance: 3 }, 4)).toBe(3);
    expect(displacedIndex(3, { type: "pull", distance: 2 }, 4)).toBe(1);
    expect(displacedIndex(1, { type: "pull", distance: 5 }, 3)).toBe(0);
    expect(displacedIndex(1, { type: "push", distance: 2 }, 2)).toBe(1);
  });

  it("pousser décale les unités dépassées d'une case vers l'avant", () => {
    const { enemies, heroes, ctx, events, lines } = context();
    const mimique = enemies[0]; // enemies est la ligne elle-même : on garde la référence avant le déplacement
    displace({ type: "push", distance: 1 }, heroes[0], mimique, ctx);
    expect(ids(lines.enemies)).toEqual(["gobelin_thesauriseur", "mimique", "percepteur_os"]);
    expect(events.displaced).toEqual([{ sourceId: heroes[0].uid, targetId: mimique.uid, from: 1, to: 2 }]);
    expect(events.positions).toBe(1);
  });

  it("tirer de 2 cases amène la position 3 en position 1", () => {
    const { enemies, heroes, ctx, lines } = context();
    displace({ type: "pull", distance: 2 }, heroes[0], enemies[2], ctx);
    expect(ids(lines.enemies)).toEqual(["percepteur_os", "mimique", "gobelin_thesauriseur"]);
  });

  it("fonctionne aussi sur la ligne des héros", () => {
    const { enemies, heroes, ctx, lines } = context();
    displace({ type: "push", distance: 1 }, enemies[1], heroes[0], ctx);
    expect(ids(lines.heroes)).toEqual(["lame", "gardien", "pretresse"]);
  });

  it("rien ne se passe en bout de ligne", () => {
    const { enemies, heroes, ctx, events, lines } = context();
    displace({ type: "pull", distance: 1 }, heroes[0], enemies[0], ctx);
    expect(ids(lines.enemies)).toEqual(["mimique", "gobelin_thesauriseur", "percepteur_os"]);
    expect(events.displaced).toEqual([]);
    expect(events.positions).toBe(0);
  });

  it("un boss immobile résiste", () => {
    const { heroes, ctx, events } = context();
    const boss = units("enemy", ["boss_avarice"])[0];
    const goblin = units("enemy", ["gobelin_thesauriseur"])[0];
    ctx.lines = { heroes, enemies: [boss, goblin] };
    displace({ type: "push", distance: 1 }, heroes[0], boss, ctx);
    expect(ctx.lines.enemies).toEqual([boss, goblin]);
    expect(events.resisted).toEqual([boss.uid]);
  });

  it("une chance ratée ne déplace pas", () => {
    const { enemies, heroes, ctx, events, lines } = context();
    displace({ type: "push", distance: 1, chance: 0 }, heroes[0], enemies[0], ctx);
    expect(ids(lines.enemies)[0]).toBe("mimique");
    expect(events.resisted).toEqual([enemies[0].uid]);
  });

  it("sans effet hors combat ou sur une unité morte", () => {
    const { enemies, heroes, ctx, lines } = context();
    displace({ type: "push", distance: 1 }, heroes[0], enemies[0], { ...ctx, lines: undefined });
    enemies[1].combat.hp = 0;
    displace({ type: "push", distance: 1 }, heroes[0], enemies[1], ctx);
    expect(ids(lines.enemies)).toEqual(["mimique", "gobelin_thesauriseur", "percepteur_os"]);
  });

  it("en combat : la Saisie du Gardien prive le Squelette de son arbalète", () => {
    const heroes = units("hero", ["gardien", "lame"]);
    const enemies = units("enemy", ["mimique", "gobelin_thesauriseur", "percepteur_os"]);
    const bus = new EventBus();
    const cm = new CombatManager({ db, rng: new Rng(3), bus, heroes, enemies });
    cm.start();
    for (let i = 0; i < 20 && cm.active?.uid !== heroes[0].uid; i++) cm.playAiTurn();
    expect(cm.active).toBe(heroes[0]);
    const archer = enemies[2];
    expect(cm.position(archer)).toBe(3);
    expect(cm.act({ type: "skill", skillId: "saisie", targetId: archer.uid }).ok).toBe(true);
    if (!archer.alive) return; // la Saisie peut l'achever ; le déplacement est testé plus haut
    expect(cm.position(archer)).toBe(1);
    expect(canUseSkill(cm, archer, db.skill("carreau"), cm.ctx)).toBe(false);
    expect(canUseSkill(cm, archer, db.skill("coup_de_crosse"), cm.ctx)).toBe(true);
  });

  it("en combat : le Coup de botte de la Lame repousse la Mimique, qui ne peut plus mordre", () => {
    const heroes = units("hero", ["gardien", "lame"]);
    const enemies = units("enemy", ["mimique", "gobelin_thesauriseur"]);
    const cm = new CombatManager({ db, rng: new Rng(5), bus: new EventBus(), heroes, enemies });
    cm.start();
    for (let i = 0; i < 20 && cm.active?.uid !== heroes[1].uid; i++) cm.playAiTurn();
    expect(cm.active).toBe(heroes[1]);
    const mimique = enemies[0];
    expect(cm.position(mimique)).toBe(1);
    expect(cm.act({ type: "skill", skillId: "coup_de_botte", targetId: mimique.uid }).ok).toBe(true);
    expect(cm.position(mimique)).toBe(2);
    expect(canUseSkill(cm, mimique, db.skill("morsure_du_coffre"), cm.ctx)).toBe(false);
    expect(canUseSkill(cm, mimique, db.skill("couvercle_brutal"), cm.ctx)).toBe(false);
  });
});
