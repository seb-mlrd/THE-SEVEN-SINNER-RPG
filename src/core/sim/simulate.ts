// Simulation d'équilibrage (PLAN.md phase 11) : des campagnes entières jouées par l'IA, sans affichage.
// Déterministe : mêmes options = mêmes chiffres. Les héros jouent avec l'IA des ennemis (choix au hasard
// parmi les compétences utiles) plus une règle simple pour les potions : c'est un joueur médiocre, pas un bon joueur.
import { CombatManager, type CombatAction } from "../combat/CombatManager";
import type { Db } from "../db";
import { EventBus } from "../events";
import {
  addHero, defaultSlotFor, equipFromChest, findHero, moveChestToRun, newGame, runInventory, type GameState,
} from "../GameState";
import { Rng, deriveSeed } from "../rng";
import { collectGold, collectItem, healParty, recruitHero } from "../rooms";
import { accessibleNodes, combatRewards, combatSetup, completeRoom, failRun, finishDungeon, roomContent, startRun, storeCombatResult } from "../run";
import { buy, shopStock } from "../shop";

export interface SimOptions {
  seeds: number;
  firstSeed: number;
  /** Nombre de donjons à enchaîner par campagne (5 = jusqu'au Thésaurier). */
  dungeons: number;
  /** Classes de l'équipe de départ ; absent = celle des règles. */
  party?: string[];
}

export interface DungeonStats {
  dungeon: number;
  attempts: number;
  wins: number;
  /** Sommes sur les donjons réussis, pour les moyennes. */
  gold: number;
  standing: number;
  equipmentFound: number;
  /** Somme, sur les tentatives, de l'or resté au hall après les achats du départ (l'or qui ne trouve pas d'usage). */
  reserve: number;
  /** Sommes sur tous les combats joués dans ce donjon. */
  combats: number;
  rounds: number;
}

export interface SimReport {
  options: SimOptions;
  perDungeon: DungeonStats[];
  /** Campagnes allées au bout des donjons demandés. */
  cleared: number;
}

/** Seuil de PV (part du max) sous lequel un héros boit une potion. */
const POTION_THRESHOLD = 0.35;
/** Potions que l'IA de hall garde dans le sac avant de partir. */
const POTIONS_TO_CARRY = 4;
const POTION_ID = "potion_soin";

export function simulate(db: Db, options: SimOptions): SimReport {
  const perDungeon: DungeonStats[] = Array.from({ length: options.dungeons }, (_, i) => ({
    dungeon: i + 1, attempts: 0, wins: 0, gold: 0, standing: 0, equipmentFound: 0, reserve: 0, combats: 0, rounds: 0,
  }));
  let cleared = 0;
  for (let s = 0; s < options.seeds; s++) {
    const state = startingState(db, options.firstSeed + s, options.party);
    let ok = true;
    for (let d = 1; d <= options.dungeons && ok; d++) {
      hallStep(db, state);
      const stats = perDungeon[d - 1];
      stats.attempts++;
      stats.reserve += state.gold;
      const result = playDungeon(db, state, stats);
      if (result.cleared) {
        stats.wins++;
        stats.gold += result.gold;
        stats.standing += result.standing;
        stats.equipmentFound += result.equipment;
        finishDungeon(db, state);
      } else {
        failRun(db, state);
        ok = false;
      }
    }
    if (ok) cleared++;
  }
  return { options, perDungeon, cleared };
}

/** Nouvelle partie ; l'équipe de départ peut être remplacée par d'autres classes. */
function startingState(db: Db, seed: number, party: string[] | undefined): GameState {
  const state = newGame(db, seed);
  if (party) {
    state.heroes = [];
    state.party = [];
    for (const id of party) addHero(db, state, id);
  }
  return state;
}

// ─── IA de hall ───────────────────────────────────────────────────
/** Entre deux donjons : équiper les emplacements vides, acheter ce qui les remplit, garnir le sac de potions. */
function hallStep(db: Db, state: GameState): void {
  equipEmptySlots(db, state);
  for (const offer of shopStock(db, state)) {
    if (offer.kind !== "equipment" || offer.soldOut || state.gold < offer.price) continue;
    if (heroWithFreeSlot(db, state, offer.itemId) && buy(db, state, offer.itemId).ok) equipEmptySlots(db, state);
  }
  const carried = () => state.runInventory.reduce((n, s) => n + (s?.itemId === POTION_ID ? s.qty : 0), 0);
  const inChest = () => state.hallChest.find((s) => s.itemId === POTION_ID)?.qty ?? 0;
  while (carried() + inChest() < POTIONS_TO_CARRY && buy(db, state, POTION_ID).ok) { /* achète */ }
  moveChestToRun(db, state, POTION_ID, Math.max(0, POTIONS_TO_CARRY - carried()));
}

function heroWithFreeSlot(db: Db, state: GameState, itemId: string): string | null {
  for (const uid of state.party) {
    const hero = findHero(state, uid);
    const slot = defaultSlotFor(db, hero, itemId);
    if (slot && hero.equipment[slot] === null) return uid;
  }
  return null;
}

function equipEmptySlots(db: Db, state: GameState): void {
  for (const stack of [...state.hallChest]) {
    if (!db.item(stack.itemId).slot) continue;
    const qty = stack.qty; // équiper retire l'objet de cette pile : on fige la quantité de départ
    for (let n = 0; n < qty; n++) {
      const uid = heroWithFreeSlot(db, state, stack.itemId);
      if (!uid) break;
      equipFromChest(db, state, uid, stack.itemId, defaultSlotFor(db, findHero(state, uid), stack.itemId)!);
    }
  }
}

// ─── Donjon ───────────────────────────────────────────────────────
interface DungeonResult {
  cleared: boolean;
  gold: number;
  standing: number;
  equipment: number;
}

function playDungeon(db: Db, state: GameState, stats: DungeonStats): DungeonResult {
  const run = startRun(db, state);
  const path = new Rng(deriveSeed(state.seed, "sim-path", run.dungeon));
  let equipment = 0;
  const loot = (items: { itemId: string; qty: number }[]) => {
    for (const s of items) {
      if (db.item(s.itemId).slot) equipment += s.qty;
      collectItem(db, state, s.itemId, s.qty); // ce qui ne rentre pas dans le sac est laissé sur place
    }
  };
  for (let guard = 0; guard < 50; guard++) {
    const node = path.pick(accessibleNodes(db, run));
    const content = roomContent(db, state, node.id);
    if (content.kind === "combat") {
      const setup = combatSetup(db, state, node.id, content.enemyIds);
      const cm = new CombatManager({ db, rng: new Rng(setup.seed), bus: new EventBus(), heroes: setup.heroes, enemies: setup.enemies, inventory: runInventory(state) });
      cm.start();
      for (let i = 0; i < 5000 && cm.phase !== "END"; i++) playTurn(cm);
      stats.combats++;
      stats.rounds += cm.round;
      storeCombatResult(state, setup.heroes);
      if (cm.result !== "victory") return { cleared: false, gold: 0, standing: 0, equipment };
      const rewards = combatRewards(db, state, node.id, cm.fallen.map((u) => u.data.id));
      collectGold(state, rewards.gold);
      loot(rewards.items);
    } else if (content.kind === "loot") {
      collectGold(state, content.rewards.gold);
      loot(content.rewards.items);
    } else if (content.kind === "heal") {
      healParty(db, state, content.percent);
    } else if (content.offer.kind === "recruit") {
      recruitHero(db, state, content.offer.heroId);
    } else {
      loot([{ itemId: content.offer.itemId, qty: 1 }]);
    }
    if (completeRoom(db, state, node.id)) {
      const standing = Object.values(run.heroes).filter((h) => h.hp > 0).length;
      return { cleared: true, gold: run.gold, standing, equipment };
    }
  }
  throw new Error("Simulation : le donjon ne se termine pas");
}

/** Un tour : potion si un héros est en danger, sinon l'IA. */
function playTurn(cm: CombatManager): void {
  if (cm.isPlayerTurn()) {
    const potion = potionAction(cm);
    if (potion && cm.act(potion).ok) return;
  }
  cm.playAiTurn();
}

function potionAction(cm: CombatManager): CombatAction | null {
  const inv = cm.ctx.inventory;
  if (!inv) return null;
  const slot = inv.slots.findIndex((s) => s?.itemId === POTION_ID);
  if (slot < 0) return null;
  const hurt = cm.heroes
    .filter((h) => h.alive && h.combat.hp / h.getStat("maxHp") < POTION_THRESHOLD)
    .sort((a, b) => a.combat.hp / a.getStat("maxHp") - b.combat.hp / b.getStat("maxHp"))[0];
  return hurt ? { type: "item", slot, targetId: hurt.uid } : null;
}
