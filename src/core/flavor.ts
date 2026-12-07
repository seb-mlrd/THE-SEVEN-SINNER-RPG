// Choix des textes d'ambiance (variantes de salles, phrases du hall, entrée en combat), tirés avec la seed.
import type { GameState, RunState } from "./GameState";
import { Rng, deriveSeed } from "./rng";

/** Numéro de variante, de 1 à `count` ; même seed = même variante. 0 s'il n'y a aucune variante. */
export function pickVariant(seed: number, count: number): number {
  if (count <= 0) return 0;
  return new Rng(seed).int(1, count);
}

/** Variante d'une salle (repos, coffre, phrase d'entrée en combat) : fixe pour un run et une salle donnés. */
export function roomVariant(run: RunState, nodeId: string, purpose: string, count: number): number {
  return pickVariant(deriveSeed(run.seed, nodeId, "flavor", purpose), count);
}

/** Phrase d'ambiance du hall : change à chaque retour (le nombre de runs lancés avance). */
export function hallVariant(state: GameState, count: number): number {
  return pickVariant(deriveSeed(state.seed, "hall", state.runsStarted, state.dungeon), count);
}

/** Position du donjon dans son péché : 1 à `dungeonsPerSin` (le dernier est le donjon boss). */
export function dungeonIndexInSin(dungeon: number, dungeonsPerSin: number): number {
  return ((dungeon - 1) % dungeonsPerSin) + 1;
}
