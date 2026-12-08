// Infobulle d'un objet : met en forme ses données et l'aperçu d'équipement calculé par core/ (aucune règle ici).
import type { Db } from "../core/db";
import { equipPreview, findHero, type GameState, type StatChange } from "../core/GameState";
import { t } from "../core/i18n";
import type { Effect, ItemData, StatModifier } from "../core/types";
import type { TooltipContent } from "./Tooltip";

/** Comparaison avec le héros sélectionné, si l'objet peut l'équiper. */
export interface ItemComparison {
  heroName: string;
  replaced: string | null; // nom de l'objet remplacé
  changes: readonly StatChange[];
}

/** Les stats avant/après viennent de core/ (equipPreview) ; ici on ne fait que les nommer. */
export function heroComparison(db: Db, state: GameState, heroUid: string, item: ItemData): ItemComparison | null {
  const preview = equipPreview(db, state, heroUid, item.id);
  if (!preview) return null;
  return {
    heroName: findHero(state, heroUid).firstName,
    replaced: preview.replaced ? db.item(preview.replaced).name : null,
    changes: preview.changes,
  };
}

function signed(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

export function modifierLine(m: StatModifier): string {
  return t(`itemTip.modifier.${m.type}`, { value: signed(m.value), stat: t(`stat.${m.stat}`) });
}

function scaled(flat: number | undefined, scaling: string | undefined, ratio: number | undefined): string {
  const parts: string[] = [];
  if (flat) parts.push(`${flat}`);
  if (scaling) parts.push(t("itemTip.scaling", { percent: Math.round((ratio ?? 1) * 100), stat: t(`stat.${scaling}`) }));
  return parts.join(" + ") || "0";
}

/** « Repousse de 1 case », avec la chance si elle n'est pas certaine. */
export function displaceLine(type: "push" | "pull", distance: number, chance?: number): string {
  let line = t(`tooltip.${type}`, { distance });
  if (chance !== undefined && chance < 1) line += t("tooltip.chance", { chance: Math.round(chance * 100) });
  return line;
}

export function effectLine(db: Db, e: Effect): string {
  switch (e.type) {
    case "damage": return t("itemTip.effect.damage", { amount: scaled(undefined, e.scaling, e.ratio), type: t(`tooltip.damageType.${e.damageType}`) });
    case "heal": return t("itemTip.effect.heal", { amount: scaled(e.flat, e.scaling, e.ratio) });
    case "restoreMana": return t("itemTip.effect.restoreMana", { amount: e.flat });
    case "cleanse": return t("tooltip.cleanse");
    case "stealItem": return t("itemTip.effect.stealItem");
    case "devourItem": {
      const after = (e.onDevour ?? []).map((x) => effectLine(db, x)).join(", ");
      return after ? t("itemTip.effect.devourItemThen", { effects: after }) : t("itemTip.effect.devourItem");
    }
    case "push":
    case "pull": return displaceLine(e.type, e.distance, e.chance);
    case "corrupt": return t("tooltip.corrupt", { amount: e.amount });
    case "copyBuffs": return t("tooltip.copyBuffs");
    case "mimic": return t("tooltip.mimic");
    case "summon": return t("tooltip.summon", { count: e.count, monster: db.monster(e.monsterId).name });
    case "applyStatus": {
      const status = db.status(e.statusId);
      let line = status.permanent ? t("tooltip.statusPermanent", { status: status.name }) : t("tooltip.status", { status: status.name, turns: e.turns });
      if ((status.kind === "dot" || status.kind === "hot") && (e.flat || e.scaling)) line += t("tooltip.perTurn", { power: scaled(e.flat, e.scaling, e.ratio) });
      if (e.chance !== undefined && e.chance < 1) line += t("tooltip.chance", { chance: Math.round(e.chance * 100) });
      return line;
    }
  }
}

export function itemTooltipText(db: Db, item: ItemData, compare: ItemComparison | null = null): TooltipContent {
  const lines: string[] = [];
  lines.push(item.slot ? t("itemTip.equipment", { slot: t(`itemSlot.${item.slot}`) }) : t("itemTip.consumable", { max: item.maxStack }));

  if (item.modifiers.length > 0) {
    lines.push("");
    for (const m of item.modifiers) lines.push(modifierLine(m));
  }
  if (item.onUse && item.onUse.length > 0) {
    lines.push("", t("itemTip.onUse"));
    for (const e of item.onUse) lines.push(`• ${effectLine(db, e)}`);
  }
  if (item.onCombatStart && item.onCombatStart.length > 0) {
    lines.push("", t("itemTip.onCombatStart"));
    for (const e of item.onCombatStart) lines.push(`• ${effectLine(db, e)}`);
  }
  if (item.flavor) lines.push("", t("itemTip.flavor", { text: item.flavor }));
  if (compare) {
    lines.push("", compare.replaced
      ? t("itemTip.compareReplace", { hero: compare.heroName, item: compare.replaced })
      : t("itemTip.compare", { hero: compare.heroName }));
    if (compare.changes.length === 0) lines.push(t("itemTip.noChange"));
    for (const c of compare.changes) lines.push(t("itemTip.statChange", { stat: t(`stat.${c.stat}`), before: c.before, after: c.after, delta: signed(c.after - c.before) }));
  }
  return { title: item.name, body: lines.join("\n"), warning: null };
}
