// IA ennemie (DESIGN.md § 7) : compétence au hasard parmi les utilisables, cible marquée d'abord, puis aux PV les plus bas.
import type { Character } from "../Character";
import type { SkillData } from "../types";
import type { CombatAction } from "./CombatManager";
import type { EffectContext } from "./context";
import { devouredSlot } from "./effects";
import { canUseSkill, lineOf, validTargets, type Lines } from "./targeting";

/** Évite les actions inutiles : soigner quelqu'un qui a tous ses PV, reposer un buff déjà actif sur soi. */
function isUseful(skill: SkillData, targets: Character[], ctx: EffectContext): boolean {
  if (skill.effects.some((e) => e.type === "stealItem") && !ctx.inventory?.slots.some((s) => s !== null)) return false;
  if (skill.effects.some((e) => e.type === "devourItem") && devouredSlot(ctx) === null) return false;
  const heals = skill.effects.some((e) => e.type === "heal");
  const onlySupport = skill.effects.every((e) => e.type !== "damage");
  if (skill.targets.side !== "enemy" && heals && onlySupport) {
    return targets.some((t) => t.combat.hp < t.getStat("maxHp"));
  }
  if (skill.targets.side === "self") {
    const statusIds = skill.effects.flatMap((e) => (e.type === "applyStatus" ? [e.statusId] : []));
    return statusIds.some((id) => !targets[0].combat.statuses.some((s) => s.dataId === id));
  }
  return true;
}

function hpRatio(c: Character): number {
  return c.combat.hp / Math.max(1, c.getStat("maxHp"));
}

export function chooseAiAction(lines: Lines, unit: Character, ctx: EffectContext): CombatAction {
  const usable = unit.skills.filter((s) => canUseSkill(lines, unit, s, ctx) && isUseful(s, validTargets(lines, unit, s, ctx), ctx));
  if (usable.length === 0) {
    // Aucune compétence possible depuis cette position : on avance d'une case si on peut.
    const line = lineOf(lines, unit);
    const i = line.indexOf(unit);
    if (i > 0) return { type: "swap", targetId: line[i - 1].uid };
    return { type: "pass" };
  }
  const skill = ctx.rng.pick(usable);
  const targets = validTargets(lines, unit, skill, ctx);
  // Une cible marquée (statut de type « mark ») passe avant les autres ; puis les PV les plus bas.
  const marked = (c: Character) => Number(c.combat.statuses.some((s) => ctx.db.status(s.dataId).kind === "mark"));
  const byLowHp = skill.targets.side === "enemy"
    ? [...targets].sort((a, b) => marked(b) - marked(a) || a.combat.hp - b.combat.hp)
    : [...targets].sort((a, b) => hpRatio(a) - hpRatio(b));
  return { type: "skill", skillId: skill.id, targetId: byLowHp[0].uid };
}
