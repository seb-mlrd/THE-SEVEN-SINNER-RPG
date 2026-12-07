// Textes de la Corruption, des vices et des effets de tentation, partagés par les scènes.
import type { CorruptionResult } from "../core/corruption";
import type { Db } from "../core/db";
import { findHero, type GameState } from "../core/GameState";
import { t } from "../core/i18n";
import type { HpChange } from "../core/temptations";
import type { RunEffect, TemptationChoice } from "../core/types";
import { modifierLine } from "./ItemTooltip";

/** Une ligne par gain de Corruption : le gain, le vice gagné, ou la jauge bloquée au seuil. */
export function corruptionLines(db: Db, state: GameState, results: readonly CorruptionResult[]): string[] {
  const { max } = db.rules.corruption;
  return results.flatMap((r) => {
    const name = findHero(state, r.heroUid).firstName;
    if (r.vice) {
      const vice = db.vice(r.vice);
      return [t("corruption.vice", { name, vice: vice.name, description: vice.description })];
    }
    if (r.gained === 0) return [t("corruption.capped", { name, max })];
    return [t("corruption.gain", { name, amount: r.gained, corruption: r.corruption, max })];
  });
}

export function hpLines(state: GameState, changes: readonly HpChange[]): string[] {
  return changes.map((c) => t("outcome.hp", { name: findHero(state, c.heroUid).firstName, change: c.change > 0 ? `+${c.change}` : `${c.change}` }));
}

function runEffectLine(db: Db, e: RunEffect): string {
  const target = (x: "chosen" | "party") => t(x === "chosen" ? "temptation.chosenHero" : "temptation.party");
  switch (e.type) {
    case "gold": return t("runEffect.gold", { amount: e.amount });
    case "corruption": return t("runEffect.corruption", { amount: e.amount, target: target(e.target) });
    case "hpPercent": return t(e.percent < 0 ? "runEffect.hpLoss" : "runEffect.hpGain", { percent: Math.abs(e.percent), target: target(e.target) });
    case "loot": return t(e.equipment ? "runEffect.lootEquipment" : "runEffect.loot", { count: e.count });
    case "item": return t("runEffect.item", { item: db.item(e.itemId).name, qty: e.qty ?? 1 });
    case "combat": return t("runEffect.combat");
  }
}

/** Ce que coûte et rapporte un choix, pour l'infobulle ; le risque n'annonce que sa chance. */
export function choiceLines(db: Db, choice: TemptationChoice): string[] {
  const lines = choice.outcome.effects.map((e) => `• ${runEffectLine(db, e)}`);
  if (choice.risk) lines.push(t("temptation.risk", { chance: Math.round(choice.risk.chance * 100) }));
  return lines;
}

/** Infobulle des vices d'un héros : nom, effets, description. */
export function viceLines(db: Db, vices: readonly string[]): string[] {
  return vices.flatMap((id) => {
    const v = db.vice(id);
    return [`${v.name} : ${v.modifiers.map(modifierLine).join(", ")}`, v.description];
  });
}
