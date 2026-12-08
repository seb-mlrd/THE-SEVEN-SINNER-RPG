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
      receiveHeal(target, healAmount(effect, source), source.uid, ctx);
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
      const slot = covetedSlot(ctx);
      if (slot === null) return;
      const taken = inv.remove(slot, 1);
      if (!taken) return;
      addStack(source.combat.stolenItems, taken.itemId, taken.qty);
      ctx.bus.emit("item_stolen", { thiefId: source.uid, itemId: taken.itemId });
      ctx.bus.emit("inventory_changed", {});
      return;
    }
    case "devourItem": {
      const inv = ctx.inventory;
      if (!inv || !source.alive) return;
      const slot = devouredSlot(ctx);
      if (slot === null) return;
      const eaten = inv.remove(slot, 1);
      if (!eaten) return;
      ctx.bus.emit("item_devoured", { eaterId: source.uid, itemId: eaten.itemId });
      ctx.bus.emit("inventory_changed", {});
      applyEffects(effect.onDevour ?? [], source, source, ctx);
      return;
    }
    case "push":
    case "pull":
      displace(effect, source, target, ctx);
      return;
    case "summon": {
      if (!source.alive || !ctx.summon) return;
      for (let i = 0; i < effect.count; i++) {
        const unit = ctx.summon(source, effect.monsterId);
        if (!unit) return;
        ctx.bus.emit("unit_summoned", { sourceId: source.uid, unitId: unit.uid });
      }
      return;
    }
    case "corrupt": {
      if (target.side !== "hero" || effect.amount <= 0) return;
      target.combat.corruption += effect.amount;
      ctx.bus.emit("corruption_gained", { targetId: target.uid, amount: effect.amount });
      return;
    }
  }
}

/**
 * Case du sac qu'un voleur convoite : l'objet le plus cher (le premier en cas d'égalité).
 * Déterministe, pour que le vol puisse être annoncé un tour à l'avance (DESIGN.md § 8).
 */
export function covetedSlot(ctx: EffectContext): number | null {
  const slots = ctx.inventory?.slots ?? [];
  let best: number | null = null;
  slots.forEach((s, i) => {
    if (!s) return;
    if (best === null || (ctx.db.item(s.itemId).price ?? 0) > (ctx.db.item(slots[best]!.itemId).price ?? 0)) best = i;
  });
  return best;
}

/** Consommable du sac qu'un dévoreur avale : le plus cher (le premier en cas d'égalité), annoncé à l'avance. */
export function devouredSlot(ctx: EffectContext): number | null {
  const slots = ctx.inventory?.slots ?? [];
  let best: number | null = null;
  slots.forEach((s, i) => {
    if (!s || !ctx.db.item(s.itemId).onUse) return;
    if (best === null || (ctx.db.item(s.itemId).price ?? 0) > (ctx.db.item(slots[best]!.itemId).price ?? 0)) best = i;
  });
  return best;
}

/**
 * Soin reçu (effet ou statut) : plafonné aux PV max. Un statut `healSiphon` en détourne une part
 * vers celui qui l'a posé, qui reçoit aussi ses effets `onSiphon`.
 */
export function receiveHeal(target: Character, amount: number, sourceId: string, ctx: EffectContext, statusId?: string): void {
  let kept = amount;
  for (const s of [...target.combat.statuses]) {
    const siphon = ctx.db.status(s.dataId).healSiphon;
    const thief = siphon ? [...(ctx.lines?.heroes ?? []), ...(ctx.lines?.enemies ?? [])].find((u) => u.uid === s.sourceId) : undefined;
    if (!siphon || !thief?.alive || kept <= 0) continue;
    const taken = Math.round((kept * siphon.percent) / 100);
    if (taken <= 0) continue;
    kept -= taken;
    const gained = Math.min(taken, thief.getStat("maxHp") - thief.combat.hp);
    thief.combat.hp += gained;
    ctx.bus.emit("heal_siphoned", { fromId: target.uid, toId: thief.uid, amount: taken });
    if (gained > 0) ctx.bus.emit("heal", { sourceId: target.uid, targetId: thief.uid, amount: gained });
    applyEffects(siphon.onSiphon ?? [], thief, thief, ctx);
  }
  const healed = Math.max(0, Math.min(kept, target.getStat("maxHp") - target.combat.hp));
  target.combat.hp += healed;
  ctx.bus.emit("heal", { sourceId, targetId: target.uid, amount: healed, ...(statusId ? { statusId } : {}) });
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
