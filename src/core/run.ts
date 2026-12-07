// Déroulé d'un run : départ du hall, progression sur la carte, fin du donjon, défaite.
import { Character } from "./Character";
import { addCorruption, type CorruptionResult } from "./corruption";
import type { Db } from "./db";
import { bossForDungeon, generateEncounter, sinForDungeon, threatBudget } from "./dungeon/encounters";
import { findNode, generateMap, type DungeonMap, type MapNode } from "./dungeon/MapGenerator";
import { emptySlots } from "./Inventory";
import { heroCharacter, type GameState, type RunState } from "./GameState";
import { Rng, deriveSeed } from "./rng";
import { companionOffer, rollChest, rollCombatRewards, standingHeroes, type CompanionOffer, type Rewards } from "./rooms";
import { pickTemptation } from "./temptations";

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

export interface CombatSetup {
  nodeId: string;
  heroes: Character[];
  enemies: Character[];
  seed: number;
}

/** Personnages d'un combat : héros encore debout (dans l'ordre de l'équipe) et ennemis de la salle. */
export function combatSetup(db: Db, state: GameState, nodeId: string, enemyIds: string[]): CombatSetup {
  const run = requireRun(state);
  return {
    nodeId,
    heroes: standingHeroes(state).map((uid) => heroCharacter(db, state, uid)),
    enemies: enemyIds.map((id, i) => new Character(db, { uid: `${nodeId}_e${i + 1}`, side: "enemy", data: db.monster(id) })),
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
}

/** Donjon terminé : l'or du run rejoint le hall, boss vaincu enregistré, donjon suivant. */
export function finishDungeon(db: Db, state: GameState): DungeonOutcome {
  const run = requireRun(state);
  const sin = isBossDungeon(db, run.dungeon) ? sinForDungeon(db, run.dungeon) : null;
  if (sin && !state.defeatedSins.includes(sin.id)) state.defeatedSins.push(sin.id);
  state.gold += run.gold;
  state.dungeon = run.dungeon + 1;
  state.run = null;
  return { dungeon: run.dungeon, gold: run.gold, sinDefeated: sin?.id ?? null };
}

/**
 * Défaite (DESIGN.md § 3, provisoire) : inventaire et or du run perdus, retour au hall,
 * la progression recule au donjon qui suit le dernier boss vaincu. Le coffre et l'or du hall sont conservés.
 */
export function failRun(db: Db, state: GameState): void {
  state.runInventory.splice(0, state.runInventory.length, ...emptySlots());
  state.dungeon = state.defeatedSins.length * db.rules.dungeonsPerSin + 1;
  state.run = null;
}

function requireRun(state: GameState): RunState {
  if (!state.run) throw new Error("Aucun run en cours");
  return state.run;
}
