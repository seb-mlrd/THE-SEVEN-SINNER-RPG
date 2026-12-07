// Application des effets génériques (objets, compétences, boss).
import type { Character } from "../Character";
import { addStack } from "../stacks";
import type { Effect } from "../types";
import type { EffectContext } from "./context";
import { computeDamage } from "./damage";
import { displace } from "./displace";
import { addStatus, cleanse } from "./statuses";

type DamageEffect = Extract<Effect, { type: "damage" }>;
type HealEffect = Extract<Effect, { type: "heal" }>;
type StatusEffectDef = Extract<Effect, { type: "applyStatus" }>;

/** Dégâts qu'un effet infligerait à une cible (formule de DESIGN.md § 7). */
export function damageAmount(effect: DamageEffect, source: Character, target: Character): number {
  const raw = source.getStat(effect.scaling) * effect.ratio;
  const reduction = target.getStat(effect.damageType === "physical" ? "defense" : "magicRes");
  return computeDamage(raw, reduction);
}

/** Soin brut d'un effet, avant plafonnement aux PV max. */
export function healAmount(effect: HealEffect, source: Character): number {
  const scaled = effect.scaling ? source.getStat(effect.scaling) * (effect.ratio ?? 1) : 0;
  return Math.round((effect.flat ?? 0) + scaled);
}

/** Puissance d'un statut calculée au moment de la pose. */
export function statusPower(effect: StatusEffectDef, source: Character): number {
  const scaled = effect.scaling ? source.getStat(effect.scaling) * (effect.ratio ?? 1) : 0;
  return Math.round((effect.flat ?? 0) + scaled);
}

export function applyEffect(effect: Effect, source: Character, target: Character, ctx: EffectContext): void {
  switch (effect.type) {
    case "damage": {
      if (!target.alive) return;
      const amount = damageAmount(effect, source, target);
      target.combat.hp = Math.max(0, target.combat.hp - amount);
      ctx.bus.emit("damage", { sourceId: source.uid, targetId: target.uid, amount, damageType: effect.damageType });
      return;
    }
    case "heal": {
      if (!target.alive) return;
      const amount = healAmount(effect, source);
      const healed = Math.max(0, Math.min(amount, target.getStat("maxHp") - target.combat.hp));
      target.combat.hp += healed;
      ctx.bus.emit("heal", { sourceId: source.uid, targetId: target.uid, amount: healed });
      return;
    }
    case "restoreMana": {
      if (!target.alive) return;
      target.combat.mana = Math.min(target.getStat("maxMana"), target.combat.mana + effect.flat);
      ctx.bus.emit("mana_changed", { unitId: target.uid, mana: target.combat.mana });
      return;
    }
    case "applyStatus": {
      if (!target.alive) return;
      if (effect.chance !== undefined && !ctx.rng.chance(effect.chance)) {
        ctx.bus.emit("status_resisted", { targetId: target.uid, statusId: effect.statusId });
        return;
      }
      const power = statusPower(effect, source);
      addStatus(target, ctx.db.status(effect.statusId), effect.turns, power, source.uid, ctx);
      return;
    }
    case "cleanse": {
      if (!target.alive) return;
      cleanse(target, ctx);
      return;
    }
    case "stealItem": {
      const inv = ctx.inventory;
      if (!inv || !source.alive) return;
      const occupied = inv.slots.flatMap((s, i) => (s ? [i] : []));
      if (occupied.length === 0) return;
      const slot = ctx.rng.pick(occupied);
      const taken = inv.remove(slot, 1);
      if (!taken) return;
      addStack(source.combat.stolenItems, taken.itemId, taken.qty);
      ctx.bus.emit("item_stolen", { thiefId: source.uid, itemId: taken.itemId });
      ctx.bus.emit("inventory_changed", {});
      return;
    }
    case "push":
    case "pull":
      displace(effect, source, target, ctx);
      return;
    case "corrupt": {
      if (target.side !== "hero" || effect.amount <= 0) return;
      target.combat.corruption += effect.amount;
      ctx.bus.emit("corruption_gained", { targetId: target.uid, amount: effect.amount });
      return;
    }
  }
}

export function applyEffects(effects: readonly Effect[], source: Character, target: Character, ctx: EffectContext): void {
  for (const e of effects) applyEffect(e, source, target, ctx);
}

/** À la mort d'un voleur, les objets volés reviennent dans l'inventaire de run (ce qui ne rentre pas est perdu). */
export function returnStolenItems(thief: Character, ctx: EffectContext): void {
  if (thief.combat.stolenItems.length === 0) return;
  const items = thief.combat.stolenItems;
  thief.combat.stolenItems = [];
  if (ctx.inventory) for (const s of items) ctx.inventory.add(ctx.db.item(s.itemId), s.qty);
  ctx.bus.emit("items_returned", { thiefId: thief.uid, items });
  ctx.bus.emit("inventory_changed", {});
}
