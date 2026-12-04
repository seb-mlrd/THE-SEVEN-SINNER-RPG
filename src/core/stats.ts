import type { StatKey, StatModifier, Stats } from "./types";

/** Toutes les stats, dans l'ordre d'affichage. */
export const STAT_KEYS: readonly StatKey[] = ["maxHp", "maxMana", "ad", "ap", "defense", "magicRes", "speed"];

/**
 * stat finale = (base + somme des bonus fixes) × (1 + somme des pourcentages / 100),
 * arrondie à l'entier le plus proche.
 */
export function computeStat(base: Stats, stat: StatKey, modifiers: readonly StatModifier[]): number {
  let flat = 0;
  let percent = 0;
  for (const m of modifiers) {
    if (m.stat !== stat) continue;
    if (m.type === "flat") flat += m.value;
    else percent += m.value;
  }
  return Math.round((base[stat] + flat) * (1 + percent / 100));
}
