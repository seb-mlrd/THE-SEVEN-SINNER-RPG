// Textes de progression partagés : passages de niveau, jalons et leurs bonus de hall.
import type { Db } from "../core/db";
import { findHero, type GameState } from "../core/GameState";
import { t } from "../core/i18n";
import { milestoneProgress } from "../core/milestones";
import type { LevelUp } from "../core/progression";
import type { HallBonus } from "../core/types";

export function bonusText(b: HallBonus): string {
  return b.type === "shopOffers" ? t("milestone.bonus.shopOffers", { amount: b.amount }) : t(`milestone.bonus.${b.type}`, { percent: b.percent });
}

/** Compte rendu de fin de donjon ou de défaite : niveaux gagnés, jalons atteints. */
export function progressLines(db: Db, state: GameState, levelUps: readonly LevelUp[], milestones: readonly string[]): string[] {
  const lines = levelUps
    .filter((l) => l.levels > 0)
    .map((l) => t("progress.levelUp", { name: findHero(state, l.heroUid).firstName, level: l.level }));
  for (const id of milestones) {
    const m = db.milestones.find((x) => x.id === id)!;
    lines.push(t("progress.milestone", { name: m.name, bonus: bonusText(m.reward) }));
  }
  return lines;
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
