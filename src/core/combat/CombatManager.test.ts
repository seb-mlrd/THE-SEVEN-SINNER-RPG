import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus } from "../events";
import { Inventory } from "../Inventory";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import { addStatus } from "./statuses";
import { canUseSkill, validTargets } from "./targeting";

const db = getDb();

function setup(heroIds: string[], monsterIds: string[], seed = 1) {
  const heroes = heroIds.map((id, i) => new Character(db, { uid: `h${i + 1}_${id}`, side: "hero", data: db.hero(id) }));
  const enemies = monsterIds.map((id, i) => new Character(db, { uid: `e${i + 1}_${id}`, side: "enemy", data: db.monster(id) }));
  const bus = new EventBus();
  const inventory = new Inventory();
  inventory.add(db.item("potion_soin"), 3);
  const cm = new CombatManager({ db, rng: new Rng(seed), bus, heroes, enemies, inventory });
  return { cm, bus, heroes, enemies, inventory };
}

/** Joue tout le combat à l'IA ; renvoie le journal des événements. */
function autoplay(cm: CombatManager, bus: EventBus, maxActions = 2000): string[] {
  const log: string[] = [];
  bus.on("turn_started", (e) => log.push(`turn ${e.unitId}`));
  bus.on("damage", (e) => log.push(`dmg ${e.sourceId}>${e.targetId} ${e.amount}`));
  bus.on("heal", (e) => log.push(`heal ${e.sourceId}>${e.targetId} ${e.amount}`));
  bus.on("status_applied", (e) => log.push(`status ${e.targetId} ${e.statusId}`));
  bus.on("unit_died", (e) => log.push(`died ${e.unitId}`));
  bus.on("combat_ended", (e) => log.push(`end ${e.victory}`));
  cm.start();
  for (let i = 0; i < maxActions && cm.phase !== "END"; i++) expect(cm.playAiTurn().ok).toBe(true);
  return log;
}

describe("CombatManager", () => {
  it("combat complet 4 contre 3 reproductible avec une seed fixe", () => {
    const run = () => {
      const { cm, bus } = setup(["gardien", "lame", "pretresse", "arcaniste"], ["mimique", "gobelin_thesauriseur", "percepteur_os"], 1234);
      const log = autoplay(cm, bus);
      return { log, result: cm.result, round: cm.round };
    };
    const a = run();
    const b = run();
    expect(a.result).not.toBeNull();
    expect(a.log.at(-1)).toMatch(/^end /);
    expect(a).toEqual(b);
  });

  it("plusieurs seeds se terminent toutes et l'équipe complète gagne la plupart du temps", () => {
    let wins = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { cm, bus } = setup(["gardien", "lame", "pretresse", "arcaniste"], ["mimique", "gobelin_thesauriseur", "percepteur_os"], seed);
      autoplay(cm, bus);
      expect(cm.phase).toBe("END");
      if (cm.result === "victory") wins++;
    }
    expect(wins).toBeGreaterThan(20);
  });

  it("démarre sur une action attendue et suit les états", () => {
    const { cm } = setup(["gardien"], ["gobelin_thesauriseur"]);
    expect(cm.phase).toBe("START");
    cm.start();
    expect(cm.phase).toBe("AWAIT_ACTION");
    expect(cm.round).toBe(1);
    expect(cm.active).not.toBeNull();
  });

  it("refuse une compétence hors position, hors portée ou sans mana", () => {
    const { cm, heroes } = setup(["gardien", "lame", "pretresse", "arcaniste"], ["mimique", "gobelin_thesauriseur", "percepteur_os"]);
    const [gardien, lame, pretresse, arcaniste] = heroes;
    const ctx = cm.ctx;
    // Nuée toxique : utilisable depuis 3-4 seulement, la Lame est en 2
    expect(canUseSkill(cm, lame, db.skill("nuee_toxique"), ctx)).toBe(false);
    expect(canUseSkill(cm, lame, db.skill("taillade"), ctx)).toBe(true);
    // Coup assommant ne vise que la position 1
    expect(validTargets(cm, gardien, db.skill("coup_assommant"), ctx).map((c) => c.uid)).toEqual(["e1_mimique"]);
    // Bénédiction (zone) depuis la position 3
    expect(validTargets(cm, pretresse, db.skill("benediction"), ctx)).toHaveLength(4);
    arcaniste.combat.mana = 0;
    expect(canUseSkill(cm, arcaniste, db.skill("nuee_toxique"), ctx)).toBe(false);
    expect(canUseSkill(cm, arcaniste, db.skill("trait_ombre"), ctx)).toBe(true);
  });

  it("act() valide l'action de l'unité active", () => {
    const { cm } = setup(["gardien", "lame"], ["gobelin_thesauriseur", "percepteur_os"]);
    cm.start();
    const unit = cm.active!;
    expect(cm.act({ type: "skill", skillId: "skill_inexistante", targetId: "x" }).ok).toBe(false);
    expect(cm.act({ type: "swap", targetId: unit.uid }).ok).toBe(false);
    expect(cm.active).toBe(unit);
    expect(cm.act({ type: "pass" }).ok).toBe(true);
    expect(cm.active).not.toBe(unit);
  });

  it("une mort fait avancer les unités de derrière", () => {
    const { cm, enemies, bus } = setup(["gardien"], ["mimique", "gobelin_thesauriseur", "percepteur_os"]);
    const died: string[] = [];
    bus.on("unit_died", (e) => died.push(e.unitId));
    cm.start();
    while (cm.active?.side !== "hero") cm.playAiTurn();
    enemies[0].combat.hp = 1;
    expect(cm.act({ type: "skill", skillId: "frappe_bouclier", targetId: enemies[0].uid }).ok).toBe(true);
    expect(died).toEqual([enemies[0].uid]);
    expect(cm.enemies.map((e) => e.uid)).toEqual([enemies[1].uid, enemies[2].uid]);
    expect(cm.fallen).toEqual([enemies[0]]);
  });

  it("échanger sa position avec un voisin", () => {
    const { cm, heroes } = setup(["gardien", "lame", "pretresse"], ["gobelin_thesauriseur"]);
    cm.start();
    while (cm.active?.uid !== heroes[1].uid) cm.act({ type: "pass" });
    expect(cm.canSwap(heroes[1], heroes[2])).toBe(true);
    expect(cm.canSwap(heroes[0], heroes[2])).toBe(false);
    expect(cm.act({ type: "swap", targetId: heroes[2].uid }).ok).toBe(true);
    expect(cm.heroes.map((h) => h.data.id)).toEqual(["gardien", "pretresse", "lame"]);
  });

  it("utiliser un objet soigne un allié et consomme l'objet", () => {
    const { cm, heroes, inventory } = setup(["gardien", "lame"], ["gobelin_thesauriseur"]);
    cm.start();
    while (cm.active?.side !== "hero") cm.playAiTurn();
    heroes[1].combat.hp = 5;
    expect(cm.usableItemSlots()).toEqual([0]);
    expect(cm.act({ type: "item", slot: 0, targetId: heroes[1].uid }).ok).toBe(true);
    expect(heroes[1].combat.hp).toBe(30);
    expect(inventory.count("potion_soin")).toBe(2);
  });

  it("la provocation oblige l'IA à cibler le provocateur", () => {
    const { cm, heroes, enemies } = setup(["lame", "gardien"], ["percepteur_os"]);
    addStatus(heroes[1], db.status("provocation"), 5, 0, heroes[1].uid, cm.ctx);
    expect(validTargets(cm, enemies[0], db.skill("carreau"), cm.ctx)).toEqual([heroes[1]]);
    const targeted: string[] = [];
    cm.ctx.bus.on("action_used", (e) => { if (e.unitId === enemies[0].uid) targeted.push(...e.targetIds); });
    cm.start();
    for (let i = 0; i < 6 && cm.phase !== "END"; i++) {
      if (cm.active?.side === "enemy") cm.playAiTurn(); else cm.act({ type: "pass" });
    }
    expect(targeted.length).toBeGreaterThan(0);
    expect(new Set(targeted)).toEqual(new Set([heroes[1].uid]));
  });

  it("une unité étourdie passe son tour", () => {
    const { cm, enemies, bus } = setup(["gardien"], ["gobelin_thesauriseur"]);
    addStatus(enemies[0], db.status("etourdissement"), 1, 0, "x", cm.ctx);
    const skipped: string[] = [];
    bus.on("turn_skipped", (e) => skipped.push(e.unitId));
    cm.start();
    while (skipped.length === 0 && cm.phase !== "END") cm.act({ type: "pass" });
    expect(skipped).toEqual([enemies[0].uid]);
  });

  it("le Thésaurier vole un objet à chaque tour et le rend en mourant", () => {
    const { cm, enemies, inventory, bus } = setup(["gardien", "lame", "pretresse", "arcaniste"], ["boss_avarice"], 7);
    const stolen: string[] = [];
    bus.on("item_stolen", (e) => stolen.push(e.itemId));
    cm.start();
    while (cm.phase !== "END" && stolen.length < 2) cm.playAiTurn();
    expect(inventory.count("potion_soin")).toBe(3 - enemies[0].combat.stolenItems.reduce((n, s) => n + s.qty, 0));
    expect(enemies[0].combat.stolenItems.length).toBeGreaterThan(0);
    enemies[0].combat.hp = 0;
    while (cm.phase !== "END") cm.playAiTurn();
    expect(cm.result).toBe("victory");
    expect(inventory.count("potion_soin")).toBe(3);
    expect(enemies[0].combat.stolenItems).toEqual([]);
  });

  it("défaite quand toute l'équipe meurt", () => {
    const { cm, heroes } = setup(["gardien"], ["gobelin_thesauriseur"]);
    cm.start();
    heroes[0].combat.hp = 1;
    heroes[0].combat.statuses.push({ dataId: "poison", turnsLeft: 3, stacks: 3, power: 50, sourceId: "x" });
    while (cm.phase !== "END") cm.act({ type: "pass" });
    expect(cm.result).toBe("defeat");
  });

  it("skillBlocker explique pourquoi une compétence est grisée", () => {
    const { cm, heroes, enemies } = setup(["gardien", "lame", "pretresse", "arcaniste"], ["mimique"]);
    const [gardien, lame, , arcaniste] = heroes;
    expect(cm.skillBlocker(arcaniste, "trait_ombre")).toBeNull();
    expect(cm.skillBlocker(lame, "nuee_toxique")).toBe("position");    // utilisable depuis 3-4, la Lame est en 2
    arcaniste.combat.mana = 0;
    expect(cm.skillBlocker(arcaniste, "nuee_toxique")).toBe("mana");
    expect(cm.skillBlocker(arcaniste, "eclat_arcanique")).toBe("mana");
    expect(cm.skillBlocker(gardien, "frappe_bouclier")).toBeNull();
    // Plus aucun ennemi vivant : la compétence n'a plus de cible.
    enemies[0].combat.hp = 0;
    expect(cm.skillBlocker(gardien, "frappe_bouclier")).toBe("no_target");
  });

  it("turnOrder : unité active d'abord, puis le reste du round, sans les morts", () => {
    const { cm, bus } = setup(["gardien", "lame", "pretresse"], ["gobelin_thesauriseur", "percepteur_os"]);
    let order: string[] = [];
    bus.on("round_started", (e) => { order = e.order; });
    cm.start();
    const first = cm.turnOrder();
    expect(first.map((u) => u.uid)).toEqual(order);
    expect(first[0]).toBe(cm.active);
    const victim = first[first.length - 1];
    victim.combat.hp = 0;
    expect(cm.turnOrder()).not.toContain(victim);
    cm.act({ type: "pass" });
    expect(cm.turnOrder()[0]).toBe(cm.active);
  });

  it("objet maudit : son effet de début de combat s'applique à son porteur", () => {
    const { cm, heroes } = setup(["gardien", "lame"], ["percepteur_os"]);
    heroes[0].equip(db.item("couronne_thesaurier"), "helmet");
    cm.start();
    expect(heroes[0].combat.corruption).toBe(5);
    expect(heroes[1].combat.corruption).toBe(0);
  });

  it("une compétence hors des compétences actives du héros est refusée", () => {
    const hero = new Character(db, { uid: "h1", side: "hero", data: db.hero("lame"), skills: ["taillade"] });
    const cm = new CombatManager({ db, rng: new Rng(1), bus: new EventBus(), heroes: [hero], enemies: [new Character(db, { uid: "e1", side: "enemy", data: db.monster("percepteur_os") })] });
    expect(cm.canUseSkill(hero, "entaille")).toBe(false);
    expect(hero.skills.map((sk) => sk.id)).toEqual(["taillade"]);
  });
});
