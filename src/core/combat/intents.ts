// Intentions ennemies (DESIGN.md § 7) : l'action qu'un ennemi a annoncée au début du round, décrite pour l'affichage.
import type { Character } from "../Character";
import type { IntentInfo, IntentKind } from "../events";
import type { SkillData } from "../types";
import type { CombatAction } from "./CombatManager";
import type { EffectContext } from "./context";
import { covetedSlot, damageAmount, devouredSlot } from "./effects";
import { affectedTargets, validTargets, type Lines } from "./targeting";

/** Famille d'une compétence, pour choisir l'icône de l'intention. */
export function skillIntentKind(skill: SkillData): IntentKind {
  if (skill.effects.some((e) => e.type === "stealItem" || e.type === "devourItem")) return "steal";
  if (skill.targets.side === "enemy") {
    if (!skill.effects.some((e) => e.type === "damage")) return "debuff";
    return skill.targets.aoe ? "attack_aoe" : "attack";
  }
  return skill.effects.some((e) => e.type === "heal") ? "heal" : "buff";
}

/**
 * Décrit une intention avec l'état actuel du combat. Si la cible annoncée est encore valide,
 * on montre toute la zone touchée et les dégâts à jour ; sinon on garde la cible annoncée.
 */
export function describeIntent(lines: Lines, unit: Character, action: CombatAction, ctx: EffectContext, find: (uid: string) => Character | undefined): IntentInfo {
  switch (action.type) {
    case "pass":
      return { unitId: unit.uid, kind: "pass", targetIds: [], damage: null };
    case "swap":
      return { unitId: unit.uid, kind: "move", targetIds: [action.targetId], damage: null };
    case "item":
      return { unitId: unit.uid, kind: "buff", targetIds: [action.targetId], damage: null };
    case "skill": {
      const skill = ctx.db.skill(action.skillId);
      const target = find(action.targetId);
      const stillValid = !!target && validTargets(lines, unit, skill, ctx).includes(target);
      const targets = stillValid ? affectedTargets(lines, unit, skill, target, ctx) : target ? [target] : [];
      const damageEffects = skill.effects.flatMap((e) => (e.type === "damage" ? [e] : []));
      const totals = targets.filter((t) => t.alive).map((t) => damageEffects.reduce((sum, e) => sum + damageAmount(e, unit, t), 0));
      const damage = damageEffects.length > 0 && totals.length > 0 ? { min: Math.min(...totals), max: Math.max(...totals) } : null;
      const kind = skillIntentKind(skill);
      const info: IntentInfo = { unitId: unit.uid, kind, skillId: skill.id, targetIds: targets.map((t) => t.uid), damage };
      if (kind === "steal") {
        const devours = skill.effects.some((e) => e.type === "devourItem");
        const slot = devours ? devouredSlot(ctx) : covetedSlot(ctx);
        info.coveted = slot === null ? null : ctx.inventory!.slots[slot]!.itemId;
        if (devours) info.devours = true;
      }
      return info;
    }
  }
}
