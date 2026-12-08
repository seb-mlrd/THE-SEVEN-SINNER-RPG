// Textes de progression partagés : passages de niveau, jalons et leurs bonus de hall.
import type { Db } from "../core/db";
import { findHero, type GameState } from "../core/GameState";
import { t } from "../core/i18n";
import { milestoneProgress } from "../core/milestones";
import type { LevelUp } from "../core/progression";
import type { HallBonus } from "../core/types";
import type { ReportSection } from "./ReportDialog";
import { COLORS } from "./ui";

export function bonusText(b: HallBonus): string {
  if (b.type === "shopOffers") return t(b.amount === 1 ? "milestone.bonus.shopOffer" : "milestone.bonus.shopOffers", { amount: b.amount });
  return t(`milestone.bonus.${b.type}`, { percent: b.percent });
}

/** Sections du compte rendu de fin de donjon ou de défaite : niveaux gagnés (regroupés par niveau), jalons atteints. */
export function progressSections(db: Db, state: GameState, levelUps: readonly LevelUp[], milestones: readonly string[]): ReportSection[] {
  const byLevel = new Map<number, string[]>();
  for (const l of levelUps.filter((x) => x.levels > 0)) {
    byLevel.set(l.level, [...(byLevel.get(l.level) ?? []), findHero(state, l.heroUid).firstName]);
  }
  const levels = [...byLevel].sort(([a], [b]) => b - a).map(([level, names]) => t("progress.levelUp", { names: joinNames(names), level }));
  if (levels.length > 0) levels.push(t("progress.levelUpHint"));
  const reached = milestones.map((id) => {
    const m = db.milestones.find((x) => x.id === id)!;
    return t("progress.milestone", { name: m.name, bonus: bonusText(m.reward) });
  });
  return [
    { heading: t("report.progress"), color: COLORS.heal, lines: levels },
    { heading: t("report.milestones"), color: COLORS.magic, lines: reached },
  ];
}

/** « Aldric, Corvin et Séverine ». */
function joinNames(names: readonly string[]): string {
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} ${t("report.and")} ${names[names.length - 1]}`;
}

/** Liste des jalons pour le hall : atteints ou non, avec leur avancement. */
export function milestoneList(db: Db, state: GameState): string {
  return db.milestones.map((m) => {
    const done = state.milestones?.includes(m.id) ?? false;
    const p = milestoneProgress(state, m.condition);
    const status = done ? t("milestone.done") : t("milestone.progress", { value: p.value, count: p.count });
    return `${m.name} (${status})\n${m.description} ${bonusText(m.reward)}`;
  }).join("\n\n");
}
