// Mise en forme des intentions ennemies calculées par core/ (aucune règle ici).
import type { IntentInfo, IntentKind } from "../../core/events";
import type { Db } from "../../core/db";
import { t } from "../../core/i18n";
import { COLORS } from "../ui";

const KIND_COLORS: Record<IntentKind, string> = {
  attack: COLORS.blood,
  attack_aoe: COLORS.blood,
  debuff: "#9a6fb0",
  heal: COLORS.heal,
  buff: COLORS.gold,
  steal: COLORS.gold,
  move: COLORS.dim,
  pass: COLORS.dim,
};

function range(r: { min: number; max: number }): string {
  return r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`;
}

/** Badge au-dessus de l'ennemi : action (et dégâts prévus) puis cible. */
export function intentBadge(db: Db, intent: IntentInfo, nameOf: (uid: string) => string): { lines: [string, string]; color: string } {
  const action = intent.kind === "steal" && intent.coveted
    ? t(intent.devours ? "intent.devours" : "intent.covets", { item: db.item(intent.coveted).name })
    : t(`intent.kind.${intent.kind}`) + (intent.damage ? ` ${range(intent.damage)}` : "");
  let target = "";
  if (intent.kind !== "move" && intent.kind !== "pass" && intent.targetIds.length > 0) {
    target = intent.targetIds.length > 1
      ? t("intent.targets", { count: intent.targetIds.length })
      : t("intent.target", { target: nameOf(intent.targetIds[0]) });
  }
  return { lines: [action, target], color: KIND_COLORS[intent.kind] };
}

/** Lignes de l'infobulle d'un ennemi survolé. */
export function intentTooltipLines(db: Db, intent: IntentInfo, nameOf: (uid: string) => string): string[] {
  if (intent.kind === "pass") return [t("intent.tooltip.pass")];
  if (intent.kind === "move") return [t("intent.tooltip.move")];
  const lines = [t("intent.tooltip.skill", { skill: intent.skillId ? db.skill(intent.skillId).name : t(`intent.kind.${intent.kind}`) })];
  if (intent.targetIds.length > 0) lines.push(t("intent.tooltip.target", { targets: intent.targetIds.map(nameOf).join(", ") }));
  if (intent.damage) lines.push(t("intent.tooltip.damage", { range: range(intent.damage) }));
  if (intent.kind === "steal") {
    const item = intent.coveted ? db.item(intent.coveted).name : "";
    lines.push(!intent.coveted ? t(intent.devours ? "intent.tooltip.nothingToDevour" : "intent.tooltip.nothingToSteal")
      : t(intent.devours ? "intent.tooltip.devours" : "intent.tooltip.covets", { item }));
  }
  return lines;
}
