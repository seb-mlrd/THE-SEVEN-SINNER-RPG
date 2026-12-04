// Qui peut faire quoi sur qui : positions, mana, cibles, provocation.
import type { Character } from "../Character";
import type { Position, SkillData } from "../types";
import type { EffectContext } from "./context";
import { isTaunting } from "./statuses";

/** Les deux lignes du combat ; l'index 0 est la position 1. */
export interface Lines {
  heroes: Character[];
  enemies: Character[];
}

export function lineOf(lines: Lines, unit: Character): Character[] {
  return unit.side === "hero" ? lines.heroes : lines.enemies;
}

export function opponentsOf(lines: Lines, unit: Character): Character[] {
  return unit.side === "hero" ? lines.enemies : lines.heroes;
}

export function positionOf(lines: Lines, unit: Character): Position | null {
  const i = lineOf(lines, unit).indexOf(unit);
  return i < 0 ? null : ((i + 1) as Position);
}

/**
 * Cibles qu'on peut désigner avec une compétence.
 * Provocation : si un adversaire ciblable provoque, seules les unités qui provoquent peuvent être visées (cible unique).
 */
export function validTargets(lines: Lines, unit: Character, skill: SkillData, ctx: EffectContext): Character[] {
  if (skill.targets.side === "self") return [unit];
  const line = skill.targets.side === "ally" ? lineOf(lines, unit) : opponentsOf(lines, unit);
  const inRange = line.filter((c, i) => c.alive && skill.targets.positions.includes((i + 1) as Position));
  if (skill.targets.side === "enemy" && !skill.targets.aoe) {
    const taunters = inRange.filter((c) => isTaunting(c, ctx));
    if (taunters.length > 0) return taunters;
  }
  return inRange;
}

/** Unités réellement touchées quand on désigne `target` : toute la zone si `aoe`. */
export function affectedTargets(lines: Lines, unit: Character, skill: SkillData, target: Character, ctx: EffectContext): Character[] {
  if (!skill.targets.aoe) return [target];
  return validTargets(lines, unit, skill, ctx);
}

/** Pourquoi une compétence est inutilisable maintenant ; null si elle est utilisable. */
export type SkillBlocker = "position" | "mana" | "no_target";

export function skillBlocker(lines: Lines, unit: Character, skill: SkillData, ctx: EffectContext): SkillBlocker | null {
  const pos = positionOf(lines, unit);
  if (pos === null || !skill.usableFrom.includes(pos)) return "position";
  if (unit.combat.mana < skill.manaCost) return "mana";
  if (validTargets(lines, unit, skill, ctx).length === 0) return "no_target";
  return null;
}

export function canUseSkill(lines: Lines, unit: Character, skill: SkillData, ctx: EffectContext): boolean {
  return skillBlocker(lines, unit, skill, ctx) === null;
}

/** On peut échanger sa place avec un allié vivant voisin. */
export function canSwap(lines: Lines, unit: Character, other: Character): boolean {
  if (unit.side !== other.side || unit === other) return false;
  const line = lineOf(lines, unit);
  const a = line.indexOf(unit), b = line.indexOf(other);
  return a >= 0 && b >= 0 && Math.abs(a - b) === 1;
}
