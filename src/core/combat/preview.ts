// Estimation de ce que ferait une compétence, pour l'infobulle. Aucun tirage, aucun effet de bord.
import type { Character } from "../Character";
import type { DamageType, SkillData, StatusId } from "../types";
import type { EffectContext } from "./context";
import { damageAmount, healAmount, statusPower } from "./effects";
import { lineOf, opponentsOf, validTargets, type Lines } from "./targeting";

export interface Range {
  min: number;
  max: number;
}

export interface SkillPreview {
  /** Dégâts totaux par cible (tous les effets de dégâts cumulés), selon la défense de chaque cible possible. */
  damage: (Range & { damageTypes: DamageType[] }) | null;
  heal: number | null;          // soin brut par cible, avant plafonnement
  mana: number | null;          // mana rendue par cible
  statuses: { statusId: StatusId; turns: number; chance: number; power: number }[];
  cleanse: boolean;
  /** Déplacement de la cible (DESIGN.md § 7). */
  displace: { type: "push" | "pull"; distance: number; chance: number } | null;
  /** Corruption donnée à chaque héros touché (DESIGN.md § 11). */
  corruption: number | null;
  /** Cibles prises en compte : les cibles valides, ou à défaut toutes les unités vivantes du camp visé. */
  estimatedOn: Character[];
}

export function previewSkill(lines: Lines, unit: Character, skill: SkillData, ctx: EffectContext): SkillPreview {
  const valid = validTargets(lines, unit, skill, ctx);
  const side = skill.targets.side === "self" ? [unit] : skill.targets.side === "ally" ? lineOf(lines, unit) : opponentsOf(lines, unit);
  const candidates = valid.length > 0 ? valid : side.filter((c) => c.alive);

  const damageEffects = skill.effects.flatMap((e) => (e.type === "damage" ? [e] : []));
  let damage: SkillPreview["damage"] = null;
  if (damageEffects.length > 0 && candidates.length > 0) {
    const totals = candidates.map((t) => damageEffects.reduce((sum, e) => sum + damageAmount(e, unit, t), 0));
    damage = { min: Math.min(...totals), max: Math.max(...totals), damageTypes: [...new Set(damageEffects.map((e) => e.damageType))] };
  }

  let heal: number | null = null;
  let mana: number | null = null;
  const statuses: SkillPreview["statuses"] = [];
  let cleanse = false;
  let displace: SkillPreview["displace"] = null;
  let corruption: number | null = null;
  for (const e of skill.effects) {
    if (e.type === "heal") heal = (heal ?? 0) + healAmount(e, unit);
    else if (e.type === "restoreMana") mana = (mana ?? 0) + e.flat;
    else if (e.type === "applyStatus") statuses.push({ statusId: e.statusId, turns: e.turns, chance: e.chance ?? 1, power: statusPower(e, unit) });
    else if (e.type === "cleanse") cleanse = true;
    else if (e.type === "push" || e.type === "pull") displace = { type: e.type, distance: e.distance, chance: e.chance ?? 1 };
    else if (e.type === "corrupt") corruption = (corruption ?? 0) + e.amount;
  }
  return { damage, heal, mana, statuses, cleanse, displace, corruption, estimatedOn: candidates };
}
