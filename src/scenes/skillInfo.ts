// Description d'une compétence hors combat (hall, choix d'amélioration) : ses effets en formules, sans cible réelle.
import type { Db } from "../core/db";
import { t } from "../core/i18n";
import type { SkillData } from "../core/types";
import { effectLine } from "./ItemTooltip";
import type { TooltipContent } from "./Tooltip";

export function skillInfoText(db: Db, skill: SkillData, note: string | null = null): TooltipContent {
  const lines = [skill.description, ""];
  for (const e of skill.effects) lines.push(`• ${effectLine(db, e)}`);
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
  if (note) lines.push("", note);
  return { title: skill.name, body: lines.join("\n"), warning: null };
}
