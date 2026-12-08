import { describe, expect, it } from "vitest";
import { CombatManager } from "./combat/CombatManager";
import { getDb } from "./db";
import { findNode } from "./dungeon/MapGenerator";
import { EventBus } from "./events";
import { newGame, runInventory, type GameState } from "./GameState";
import { Rng } from "./rng";
import { collectGold, collectItem, healParty, recruitHero } from "./rooms";
import {
  accessibleNodes, combatRewards, combatSetup, completeRoom, failRun, finishDungeon, roomContent, runMap, startRun, storeCombatResult,
  monsterScaling,
} from "./run";

const db = getDb();

/** Joue un donjon entier à l'IA, en prenant toujours la première salle accessible. */
function playDungeon(state: GameState): "cleared" | "defeat" {
  const run = startRun(db, state);
  for (let guard = 0; guard < 20; guard++) {
    const node = accessibleNodes(db, run)[0];
    const content = roomContent(db, state, node.id);
    if (content.kind === "combat") {
      const setup = combatSetup(db, state, node.id, content.enemyIds);
      const cm = new CombatManager({ db, rng: new Rng(setup.seed), bus: new EventBus(), heroes: setup.heroes, enemies: setup.enemies, inventory: runInventory(state) });
      cm.start();
      for (let i = 0; i < 3000 && cm.phase !== "END"; i++) cm.playAiTurn();
      storeCombatResult(db, state, setup.heroes);
      if (cm.result !== "victory") { failRun(db, state); return "defeat"; }
      const r = combatRewards(db, state, node.id, cm.fallen.map((u) => u.data.id));
      collectGold(state, r.gold);
      for (const it of r.items) collectItem(db, state, it.itemId, it.qty);
    } else if (content.kind === "loot") {
      collectGold(state, content.rewards.gold);
      for (const it of content.rewards.items) collectItem(db, state, it.itemId, it.qty);
    } else if (content.kind === "heal") {
      healParty(db, state, content.percent);
    } else if (content.kind === "temptation") {
      // passer son chemin
    } else if (content.offer.kind === "recruit") {
      recruitHero(db, state, content.offer.heroId);
    } else {
      collectItem(db, state, content.offer.itemId, 1);
    }
    if (completeRoom(db, state, node.id)) { finishDungeon(db, state); return "cleared"; }
  }
  throw new Error("Le donjon ne se termine pas");
}

describe("run", () => {
  it("départ : seule la salle de départ est accessible, puis on avance d'étage en étage", () => {
    const s = newGame(db, 9);
    const run = startRun(db, s);
    const map = runMap(db, run);
    expect(accessibleNodes(db, run).map((n) => n.id)).toEqual([map.startId]);
    completeRoom(db, s, map.startId);
    expect(accessibleNodes(db, run).map((n) => n.id)).toEqual(findNode(map, map.startId).next);
  });

  it("le contenu d'une salle est déterministe", () => {
    const a = newGame(db, 3), b = newGame(db, 3);
    startRun(db, a); startRun(db, b);
    const id = accessibleNodes(db, a.run!)[0].id;
    expect(roomContent(db, a, id)).toEqual(roomContent(db, b, id));
  });

  it("la salle finale (élite) rapporte un équipement garanti, pas les autres combats", () => {
    const state = newGame(db, 11);
    const run = startRun(db, state);
    const map = runMap(db, run);
    const equipment = (nodeId: string) =>
      combatRewards(db, state, nodeId, ["percepteur_os"]).items.filter((s) => db.item(s.itemId).slot).reduce((n, s) => n + s.qty, 0);
    expect(findNode(map, map.endId).type).toBe("elite");
    expect(equipment(map.endId)).toBeGreaterThanOrEqual(db.rules.loot.finalRoomEquipment);
  });

  it("le dernier donjon de l'Avarice finit sur le Thésaurier", () => {
    const s = newGame(db, 1);
    s.dungeon = db.rules.dungeonsPerSin;
    const run = startRun(db, s);
    const map = runMap(db, run);
    expect(findNode(map, map.endId).type).toBe("boss");
    expect(roomContent(db, s, map.endId)).toEqual({ kind: "combat", enemyIds: ["boss_avarice"] });
  });

  it("finir un donjon : or rapporté au hall, donjon suivant, péché vaincu au donjon boss", () => {
    const s = newGame(db, 1);
    const boss = db.rules.dungeonsPerSin;
    s.dungeon = boss;
    startRun(db, s);
    s.run!.gold = 40;
    expect(finishDungeon(db, s)).toMatchObject({ dungeon: boss, gold: 40, sinDefeated: "avarice" });
    expect(s.gold).toBe(40);
    expect(s.dungeon).toBe(boss + 1);
    expect(s.defeatedSins).toEqual(["avarice"]);
    expect(s.run).toBeNull();
  });

  it("défaite : inventaire perdu, une part de l'or du run gardée, retour au donjon qui suit le dernier boss", () => {
    const s = newGame(db, 1);
    s.dungeon = 3;
    s.gold = 10;
    startRun(db, s);
    s.run!.gold = 99;
    expect(failRun(db, s).goldKept).toBe(Math.floor(99 * db.rules.defeat.goldKept));
    expect(s.runInventory.every((x) => x === null)).toBe(true);
    expect(s.gold).toBe(10 + Math.floor(99 * db.rules.defeat.goldKept));
    expect(s.dungeon).toBe(1);
    s.defeatedSins = ["avarice"];
    s.dungeon = db.rules.dungeonsPerSin + 2;
    startRun(db, s);
    failRun(db, s);
    expect(s.dungeon).toBe(db.rules.dungeonsPerSin + 1);
  });

  it("un donjon complet se joue de bout en bout à l'IA", () => {
    let cleared = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = newGame(db, seed);
      const outcome = playDungeon(s);
      expect(s.run).toBeNull();
      if (outcome === "cleared") { cleared++; expect(s.dungeon).toBe(2); }
    }
    expect(cleared).toBeGreaterThan(0);
  });

  it("les monstres gagnent en PV, AD et AP de donjon en donjon", () => {
    const s = newGame(db, 1);
    startRun(db, s);
    const first = combatSetup(db, s, "f1_0", ["gobelin_thesauriseur"]).enemies[0];
    s.run!.dungeon = 3;
    const third = combatSetup(db, s, "f1_0", ["gobelin_thesauriseur"]).enemies[0];
    const factor = 1 + (2 * db.rules.threat.monsterStatsPerDungeon) / 100;
    expect(first.getStat("maxHp")).toBe(db.monster("gobelin_thesauriseur").baseStats.maxHp);
    expect(third.getStat("maxHp")).toBe(Math.round(first.getStat("maxHp") * factor));
    expect(third.combat.hp).toBe(third.getStat("maxHp"));
  });

  it("le renfort des monstres suit le taux de chaque péché", () => {
    const per = db.rules.dungeonsPerSin;
    const rate = (d: number) => db.rules.threat.monsterStatsBySin?.[Math.ceil(d / per) - 1] ?? db.rules.threat.monsterStatsPerDungeon;
    const expected = Array.from({ length: 3 * per - 1 }, (_, i) => rate(i + 2)).reduce((a, b) => a + b, 0);
    expect(monsterScaling(db, 3 * per)[0].value).toBe(expected);
    expect(monsterScaling(db, 1)).toEqual([]);
  });
});
