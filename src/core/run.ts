// Déroulé d'un run : départ du hall, progression sur la carte, fin du donjon, défaite.
import { recordSeen } from "./bestiary";
import { Character } from "./Character";
import { addCorruption, type CorruptionResult } from "./corruption";
import type { Db } from "./db";
import { bossForDungeon, generateEncounter, sinForDungeon, threatBudget } from "./dungeon/encounters";
import { findNode, generateMap, type DungeonMap, type MapNode } from "./dungeon/MapGenerator";
import { emptySlots } from "./Inventory";
import { heroCharacter, type GameState, type RunState } from "./GameState";
import { Rng, deriveSeed } from "./rng";
import { companionOffer, rollChest, rollCombatRewards, standingHeroes, type CompanionOffer, type Rewards } from "./rooms";
import { checkMilestones, hallBonus, records } from "./milestones";
import { grantXp, type LevelUp } from "./progression";
import { pickTemptation } from "./temptations";
import type { StatModifier } from "./types";

export type RoomContent =
  | { kind: "combat"; enemyIds: string[] }
  | { kind: "loot"; rewards: Rewards }
  | { kind: "heal"; percent: number }
  | { kind: "companion"; offer: CompanionOffer }
  | { kind: "temptation"; temptationId: string };

export function isBossDungeon(db: Db, dungeon: number): boolean {
  return bossForDungeon(db, dungeon) !== null;
}

export function startRun(db: Db, state: GameState): RunState {
  if (state.run) return state.run;
  if (state.party.length === 0) throw new Error("Aucun héros dans l'équipe");
  const seed = deriveSeed(state.seed, "dungeon", state.dungeon, state.runsStarted);
  state.runsStarted++;
  const heroes: RunState["heroes"] = {};
  for (const uid of state.party) {
    const c = heroCharacter(db, state, uid);
    heroes[uid] = { hp: c.getStat("maxHp"), mana: c.getStat("maxMana") };
  }
  state.run = { seed, dungeon: state.dungeon, currentNodeId: null, visited: [], heroes, gold: 0 };
  return state.run;
}

const mapCache = new Map<string, DungeonMap>();
/** Carte du run, régénérée depuis la seed (jamais stockée dans la sauvegarde). */
export function runMap(db: Db, run: RunState): DungeonMap {
  const finalType = isBossDungeon(db, run.dungeon) ? "boss" : "elite";
  const key = `${run.seed}:${finalType}`;
  let map = mapCache.get(key);
  if (!map) {
    map = generateMap(run.seed, db.rules.map, finalType);
    mapCache.set(key, map);
  }
  return map;
}

export function accessibleNodes(db: Db, run: RunState): MapNode[] {
  const map = runMap(db, run);
  if (run.currentNodeId === null) return [findNode(map, map.startId)];
  return findNode(map, run.currentNodeId).next.map((id) => findNode(map, id));
}

/** Seed propre à une salle : même run + même salle = même contenu. */
export function roomSeed(run: RunState, nodeId: string, purpose: string): number {
  return deriveSeed(run.seed, nodeId, purpose);
}

export function roomContent(db: Db, state: GameState, nodeId: string): RoomContent {
  const run = requireRun(state);
  const node = findNode(runMap(db, run), nodeId);
  const rng = new Rng(roomSeed(run, nodeId, "content"));
  const sinId = sinForDungeon(db, run.dungeon)?.id;
  switch (node.type) {
    case "monsters":
      return { kind: "combat", enemyIds: generateEncounter(db, rng, threatBudget(db, run.dungeon, node.floor), sinId) };
    case "elite":
      return { kind: "combat", enemyIds: generateEncounter(db, rng, threatBudget(db, run.dungeon, node.floor, true), sinId) };
    case "boss":
      return { kind: "combat", enemyIds: [bossForDungeon(db, run.dungeon)!] };
    case "loot":
      return { kind: "loot", rewards: rollChest(db, rng, run.dungeon) };
    case "heal":
      return { kind: "heal", percent: db.rules.healRoomPercent };
    case "companion":
      return { kind: "companion", offer: companionOffer(db, state, rng) };
    case "temptation": {
      const temptationId = pickTemptation(db, rng, sinId);
      // Péché sans tentation écrite : la salle devient un coffre.
      return temptationId ? { kind: "temptation", temptationId } : { kind: "loot", rewards: rollChest(db, rng, run.dungeon) };
    }
  }
}

/** Les monstres gagnent en PV, AD et AP de donjon en donjon, pour suivre les niveaux des héros. */
export function monsterScaling(db: Db, dungeon: number): StatModifier[] {
  // Chaque donjon après le premier ajoute le taux de son péché : la courbe peut ralentir plus loin dans le jeu.
  const { monsterStatsPerDungeon: base, monsterStatsBySin: bySin } = db.rules.threat;
  let value = 0;
  for (let d = 2; d <= dungeon; d++) value += bySin?.[Math.ceil(d / db.rules.dungeonsPerSin) - 1] ?? base;
  if (value <= 0) return [];
  return (["maxHp", "ad", "ap"] as const).map((stat) => ({ stat, type: "percent", value }));
}

export interface CombatSetup {
  nodeId: string;
  heroes: Character[];
  enemies: Character[];
  seed: number;
}

/** Personnages d'un combat : héros encore debout (dans l'ordre de l'équipe) et ennemis de la salle. */
export function combatSetup(db: Db, state: GameState, nodeId: string, enemyIds: string[]): CombatSetup {
  const run = requireRun(state);
  recordSeen(state, enemyIds);
  return {
    nodeId,
    heroes: standingHeroes(state).map((uid) => heroCharacter(db, state, uid)),
    enemies: enemyIds.map((id, i) => new Character(db, { uid: `${nodeId}_e${i + 1}`, side: "enemy", data: db.monster(id), modifiers: monsterScaling(db, run.dungeon) })),
    seed: roomSeed(run, nodeId, "combat"),
  };
}

/**
 * Reporte PV et mana des héros après un combat (les statuts disparaissent) et leur Corruption :
 * celle reçue pendant le combat, plus `corruption.onFall` pour un héros tombé (DESIGN.md § 11).
 * Renvoie les gains de Corruption, pour le compte rendu.
 */
export function storeCombatResult(db: Db, state: GameState, heroes: readonly Character[]): CorruptionResult[] {
  const run = requireRun(state);
  const results: CorruptionResult[] = [];
  for (const h of heroes) {
    run.heroes[h.uid] = { hp: Math.max(0, h.combat.hp), mana: h.combat.mana };
    const amount = h.combat.corruption + (h.alive ? 0 : db.rules.corruption.onFall);
    if (amount > 0) results.push(addCorruption(db, state, h.uid, amount));
  }
  return results;
}

export function combatRewards(db: Db, state: GameState, nodeId: string, defeatedMonsterIds: readonly string[]): Rewards {
  const run = requireRun(state);
  const type = findNode(runMap(db, run), nodeId).type;
  return rollCombatRewards(db, new Rng(roomSeed(run, nodeId, "rewards")), defeatedMonsterIds, {
    dungeon: run.dungeon,
    finalRoom: type === "elite" || type === "boss",
  });
}

/** La salle est terminée : le joueur s'y trouve désormais. Renvoie true si c'était la salle finale. */
export function completeRoom(db: Db, state: GameState, nodeId: string): boolean {
  const run = requireRun(state);
  run.visited.push(nodeId);
  run.currentNodeId = nodeId;
  return nodeId === runMap(db, run).endId;
}

export interface DungeonOutcome {
  dungeon: number;
  gold: number;
  sinDefeated: string | null;
  levelUps: LevelUp[];
  milestones: string[]; // jalons atteints à cette occasion
}

/** Expérience de fin de donjon pour chaque héros de l'équipe, augmentée par les jalons. */
function partyXp(db: Db, state: GameState, run: RunState, base: (standing: boolean) => number): LevelUp[] {
  const factor = 1 + hallBonus(db, state, "xpPercent") / 100;
  return state.party.map((uid) => grantXp(db, state, uid, base((run.heroes[uid]?.hp ?? 0) > 0) * factor));
}

/** Donjon terminé : l'or du run rejoint le hall, boss vaincu enregistré, expérience, jalons, donjon suivant. */
export function finishDungeon(db: Db, state: GameState): DungeonOutcome {
  const run = requireRun(state);
  const sin = isBossDungeon(db, run.dungeon) ? sinForDungeon(db, run.dungeon) : null;
  if (sin && !state.defeatedSins.includes(sin.id)) state.defeatedSins.push(sin.id);
  state.gold += run.gold;
  const rec = records(state);
  rec.dungeonsCleared++;
  if (state.party.every((uid) => (run.heroes[uid]?.hp ?? 0) > 0)) rec.flawlessDungeons++;
  const { cleared, standingBonus } = db.rules.progression.xp;
  const levelUps = partyXp(db, state, run, (standing) => cleared + (standing ? standingBonus : 0));
  state.dungeon = run.dungeon + 1;
  state.run = null;
  return { dungeon: run.dungeon, gold: run.gold, sinDefeated: sin?.id ?? null, levelUps, milestones: checkMilestones(db, state) };
}

export interface DefeatOutcome {
  goldKept: number;
  levelUps: LevelUp[];
  milestones: string[];
}

/**
 * Défaite (DESIGN.md § 3) : l'inventaire du run est perdu, une part de son or rejoint le hall,
 * un peu d'expérience est gagnée, et la progression recule au donjon qui suit le dernier boss vaincu.
 * Le coffre et l'or du hall sont conservés.
 */
export function failRun(db: Db, state: GameState): DefeatOutcome {
  const run = requireRun(state);
  state.runInventory.splice(0, state.runInventory.length, ...emptySlots());
  const share = Math.min(1, db.rules.defeat.goldKept + hallBonus(db, state, "defeatGoldKept") / 100);
  const goldKept = Math.floor(run.gold * share);
  state.gold += goldKept;
  records(state).defeats++;
  const levelUps = partyXp(db, state, run, () => db.rules.progression.xp.defeat);
  state.dungeon = state.defeatedSins.length * db.rules.dungeonsPerSin + 1;
  state.run = null;
  return { goldKept, levelUps, milestones: checkMilestones(db, state) };
}

function requireRun(state: GameState): RunState {
  if (!state.run) throw new Error("Aucun run en cours");
  return state.run;
}
