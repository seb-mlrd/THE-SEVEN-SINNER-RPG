// Infobulle d'une compétence : met en forme les informations calculées par core/ (aucune règle ici).
import type { Character } from "../../core/Character";
import type { CombatManager } from "../../core/combat/CombatManager";
import type { Range } from "../../core/combat/preview";
import type { Db } from "../../core/db";
import { t } from "../../core/i18n";
import { displaceLine } from "../ItemTooltip";
import type { TooltipContent } from "../Tooltip";

function range(r: Range): string {
  return r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`;
}

/** Lignes de l'infobulle : titre, corps, et la raison du blocage s'il y en a une. */
export function skillTooltipText(db: Db, cm: CombatManager, unit: Character, skillId: string): TooltipContent {
  const skill = db.skill(skillId);
  const preview = cm.previewSkill(unit, skillId);
  const lines: string[] = [skill.description, ""];

  if (preview.damage) {
    const types = preview.damage.damageTypes.map((d) => t(`tooltip.damageType.${d}`)).join(", ");
    lines.push(t("tooltip.damage", { range: range(preview.damage), types }));
  }
  if (preview.heal !== null) lines.push(t("tooltip.heal", { amount: preview.heal }));
  if (preview.mana !== null) lines.push(t("tooltip.mana", { amount: preview.mana }));
  for (const s of preview.statuses) {
    const kind = db.status(s.statusId).kind;
    let line = t("tooltip.status", { status: db.status(s.statusId).name, turns: s.turns });
    if ((kind === "dot" || kind === "hot") && s.power > 0) line += t("tooltip.perTurn", { power: s.power });
    if (s.chance < 1) line += t("tooltip.chance", { chance: Math.round(s.chance * 100) });
    lines.push(line);
  }
  if (preview.cleanse) lines.push(t("tooltip.cleanse"));
  if (preview.displace) lines.push(displaceLine(preview.displace.type, preview.displace.distance, preview.displace.chance));
  if (preview.corruption) lines.push(t("tooltip.corrupt", { amount: preview.corruption }));

  lines.push("");
  lines.push(t("tooltip.from", { positions: skill.usableFrom.join("-") }));
  lines.push(skill.targets.side === "self"
    ? t("tooltip.targetsSelf")
    : t("tooltip.targets", {
        side: t(`combat.side.${skill.targets.side}`),
        positions: skill.targets.positions.join("-"),
        aoe: skill.targets.aoe ? t("combat.aoe") : "",
      }));
  lines.push(skill.manaCost > 0 ? t("tooltip.cost", { cost: skill.manaCost }) : t("tooltip.free"));

  const blocker = cm.skillBlocker(unit, skillId);
  let blocked: string | null = null;
  if (blocker === "position") blocked = t("tooltip.blocked.position", { positions: skill.usableFrom.join("-"), current: cm.position(unit) ?? "—" });
  else if (blocker === "mana") blocked = t("tooltip.blocked.mana", { cost: skill.manaCost, mana: unit.combat.mana });
  else if (blocker === "no_target") blocked = t("tooltip.blocked.no_target");

  return { title: skill.name, body: lines.join("\n"), warning: blocked };
}
