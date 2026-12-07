// Corruption et vices (DESIGN.md § 11) : jauge par héros, vice au seuil, indulgences du Colporteur.
import type { Db } from "./db";
import { sinForDungeon } from "./dungeon/encounters";
import { findHero, heroCharacter, type GameState } from "./GameState";
import { Rng, deriveSeed } from "./rng";

export interface CorruptionResult {
  heroUid: string;
  gained: number;     // Corruption réellement ajoutée (0 si la jauge est bloquée)
  corruption: number; // jauge après coup
  vice: string | null; // vice gagné à cette occasion
}

export function corruptionOf(state: GameState, heroUid: string): number {
  return findHero(state, heroUid).corruption ?? 0;
}

export function vicesOf(state: GameState, heroUid: string): readonly string[] {
  return findHero(state, heroUid).vices ?? [];
}

/** Vices encore à gagner pour le péché du donjon en cours (ou du prochain, au hall). */
function availableVices(db: Db, state: GameState, owned: readonly string[]): string[] {
  const sin = sinForDungeon(db, state.run?.dungeon ?? state.dungeon);
  if (!sin) return [];
  return [...db.vices.values()].filter((v) => v.sin === sin.id && !owned.includes(v.id)).map((v) => v.id);
}

/**
 * Ajoute de la Corruption à un héros. Au seuil, il gagne un vice tiré parmi ceux du péché en cours
 * et la jauge repart de 0 (le surplus est perdu). Sans vice possible (maximum atteint, aucun vice pour ce péché),
 * la jauge reste bloquée au seuil.
 */
export function addCorruption(db: Db, state: GameState, heroUid: string, amount: number): CorruptionResult {
  const hero = findHero(state, heroUid);
  const { max, maxVices } = db.rules.corruption;
  const before = hero.corruption ?? 0;
  const owned = hero.vices ?? [];
  let after = Math.min(max, before + Math.max(0, amount));
  let vice: string | null = null;
  if (after >= max && owned.length < maxVices) {
    const candidates = availableVices(db, state, owned);
    if (candidates.length > 0) {
      vice = new Rng(deriveSeed(state.seed, "vice", heroUid, owned.length)).pick(candidates);
      hero.vices = [...owned, vice];
      after = 0;
      keepRunResourcesInBounds(db, state, heroUid);
    }
  }
  hero.corruption = after;
  return { heroUid, gained: vice ? max - before : after - before, corruption: after, vice };
}

/** Un vice peut baisser les PV ou la mana max : les ressources du run suivent. */
function keepRunResourcesInBounds(db: Db, state: GameState, heroUid: string): void {
  const rs = state.run?.heroes[heroUid];
  if (!rs) return;
  const c = heroCharacter(db, state, heroUid);
  rs.hp = Math.min(rs.hp, c.getStat("maxHp"));
  rs.mana = Math.min(rs.mana, c.getStat("maxMana"));
}

// ─── Indulgences (au hall, chez le Colporteur) ──────────────────
export function indulgencePrice(db: Db, state: GameState): number {
  const { basePrice, priceStep } = db.rules.corruption.indulgence;
  return basePrice + priceStep * (state.indulgencesBought ?? 0);
}

/** Retire de la Corruption à un héros contre de l'or ; refusé pendant un run, sans Corruption ou sans assez d'or. */
export function buyIndulgence(db: Db, state: GameState, heroUid: string): boolean {
  const hero = findHero(state, heroUid);
  const price = indulgencePrice(db, state);
  if (state.run || (hero.corruption ?? 0) <= 0 || state.gold < price) return false;
  state.gold -= price;
  hero.corruption = Math.max(0, (hero.corruption ?? 0) - db.rules.corruption.indulgence.amount);
  state.indulgencesBought = (state.indulgencesBought ?? 0) + 1;
  return true;
}
