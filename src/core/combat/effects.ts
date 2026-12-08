// Application des effets génériques (objets, compétences, boss).
import type { Character } from "../Character";
import { addStack } from "../stacks";
import type { Effect, ItemStack, StatKey } from "../types";
import type { EffectContext } from "./context";
import { computeDamage } from "./damage";
import { displace } from "./displace";
import { addStatus, cleanse } from "./statuses";

type EffectType = Effect["type"];
type EffectOf<K extends EffectType> = Extract<Effect, { type: K }>;
type Handler<K extends EffectType> = (effect: EffectOf<K>, source: Character, target: Character, ctx: EffectContext) => void;

// ─── Calculs (aussi utilisés par les aperçus et les intentions) ──

/** Dégâts qu'un effet infligerait à une cible (formule de DESIGN.md § 7). */
export function damageAmount(effect: EffectOf<"damage">, source: Character, target: Character): number {
  const raw = source.getStat(effect.scaling) * effect.ratio;
  const reduction = target.getStat(effect.damageType === "physical" ? "defense" : "magicRes");
  return computeDamage(raw, reduction);
}

/** Valeur `flat + stat(scaling) × ratio` du lanceur, arrondie. */
function scaledAmount(effect: { scaling?: StatKey; ratio?: number; flat?: number }, source: Character): number {
  const scaled = effect.scaling ? source.getStat(effect.scaling) * (effect.ratio ?? 1) : 0;
  return Math.round((effect.flat ?? 0) + scaled);
}

/** Soin brut d'un effet, avant plafonnement aux PV max. */
export function healAmount(effect: EffectOf<"heal">, source: Character): number {
  return scaledAmount(effect, source);
}

/** Puissance d'un statut calculée au moment de la pose. */
export function statusPower(effect: EffectOf<"applyStatus">, source: Character): number {
  return scaledAmount(effect, source);
}

// ─── Sac de l'équipe (vol, dévoration) ───────────────────────────

/** Case du sac contenant l'objet le plus cher parmi ceux retenus (la première en cas d'égalité). */
function mostValuableSlot(ctx: EffectContext, eligible: (itemId: string) => boolean): number | null {
  const slots = ctx.inventory?.slots ?? [];
  const price = (i: number): number => ctx.db.item(slots[i]!.itemId).price ?? 0;
  let best: number | null = null;
  slots.forEach((s, i) => {
    if (s && eligible(s.itemId) && (best === null || price(i) > price(best))) best = i;
  });
  return best;
}

/**
 * Case du sac qu'un voleur convoite : l'objet le plus cher (le premier en cas d'égalité).
 * Déterministe, pour que le vol puisse être annoncé un tour à l'avance (DESIGN.md § 8).
 */
export function covetedSlot(ctx: EffectContext): number | null {
  return mostValuableSlot(ctx, () => true);
}

/** Consommable du sac qu'un dévoreur avale : le plus cher (le premier en cas d'égalité), annoncé à l'avance. */
export function devouredSlot(ctx: EffectContext): number | null {
  return mostValuableSlot(ctx, (itemId) => ctx.db.item(itemId).onUse !== undefined);
}

/** Retire un objet d'une case du sac ; `announce` émet l'événement propre à l'effet, avant la mise à jour du sac. */
function takeFromBag(ctx: EffectContext, slot: number | null, announce: (taken: ItemStack) => void): ItemStack | null {
  if (slot === null || !ctx.inventory) return null;
  const taken = ctx.inventory.remove(slot, 1);
  if (!taken) return null;
  announce(taken);
  ctx.bus.emit("inventory_changed", {});
  return taken;
}

// ─── Handlers : un par type d'effet ──────────────────────────────

/** L'effet ne s'applique qu'à une cible vivante. */
function onLivingTarget<K extends EffectType>(handler: Handler<K>): Handler<K> {
  return (effect, source, target, ctx) => {
    if (target.alive) handler(effect, source, target, ctx);
  };
}

/** L'effet n'a lieu que si son lanceur est vivant. */
function byLivingSource<K extends EffectType>(handler: Handler<K>): Handler<K> {
  return (effect, source, target, ctx) => {
    if (source.alive) handler(effect, source, target, ctx);
  };
}

// Le type de la table oblige à fournir un handler pour chaque type d'`Effect` (sinon, erreur de compilation).
const handlers: { [K in EffectType]: Handler<K> } = {
  damage: onLivingTarget((effect, source, target, ctx) => {
    const amount = damageAmount(effect, source, target);
    target.combat.hp = Math.max(0, target.combat.hp - amount);
    ctx.bus.emit("damage", { sourceId: source.uid, targetId: target.uid, amount, damageType: effect.damageType });
    if (amount > 0) onDamaged(target, ctx);
    riposte(target, source, ctx);
  }),

  heal: onLivingTarget((effect, source, target, ctx) => {
    receiveHeal(target, healAmount(effect, source), source.uid, ctx);
  }),

  restoreMana: onLivingTarget((effect, _source, target, ctx) => {
    target.combat.mana = Math.min(target.getStat("maxMana"), target.combat.mana + effect.flat);
    ctx.bus.emit("mana_changed", { unitId: target.uid, mana: target.combat.mana });
  }),

  applyStatus: onLivingTarget((effect, source, target, ctx) => {
    if (effect.chance !== undefined && !ctx.rng.chance(effect.chance)) {
      ctx.bus.emit("status_resisted", { targetId: target.uid, statusId: effect.statusId });
      return;
    }
    addStatus(target, ctx.db.status(effect.statusId), effect.turns, statusPower(effect, source), source.uid, ctx);
  }),

  cleanse: onLivingTarget((_effect, _source, target, ctx) => {
    cleanse(target, ctx);
  }),

  stealItem: byLivingSource((_effect, source, _target, ctx) => {
    takeFromBag(ctx, covetedSlot(ctx), (taken) => {
      addStack(source.combat.stolenItems, taken.itemId, taken.qty);
      ctx.bus.emit("item_stolen", { thiefId: source.uid, itemId: taken.itemId });
    });
  }),

  devourItem: byLivingSource((effect, source, _target, ctx) => {
    const eaten = takeFromBag(ctx, devouredSlot(ctx), (taken) => {
      ctx.bus.emit("item_devoured", { eaterId: source.uid, itemId: taken.itemId });
    });
    if (eaten) applyEffects(effect.onDevour ?? [], source, source, ctx);
  }),

  push: displace,
  pull: displace,

  summon: byLivingSource((effect, source, _target, ctx) => {
    if (!ctx.summon) return;
    for (let i = 0; i < effect.count; i++) {
      const unit = ctx.summon(source, effect.monsterId);
      if (!unit) return;
      ctx.bus.emit("unit_summoned", { sourceId: source.uid, unitId: unit.uid });
    }
  }),

  copyBuffs: onLivingTarget(byLivingSource((_effect, source, target, ctx) => {
    for (const s of [...target.combat.statuses]) {
      const data = ctx.db.status(s.dataId);
      // Ni les règles de boss (permanents), ni les provocations ou marques, ni ce qu'il porte déjà.
      if (data.harmful || data.permanent || data.kind === "taunt" || data.kind === "mark") continue;
      if (source.combat.statuses.some((x) => x.dataId === s.dataId)) continue;
      addStatus(source, data, s.turnsLeft, s.power, source.uid, ctx);
      const copy = source.combat.statuses.find((x) => x.dataId === s.dataId)!;
      copy.stacks = s.stacks;
      ctx.bus.emit("buff_copied", { unitId: source.uid, fromId: target.uid, statusId: s.dataId });
    }
  })),

  mimic: onLivingTarget(byLivingSource((effect, source, target, ctx) => {
    const skillId = source.combat.lastSkillTaken;
    if (!skillId) return applyEffects(effect.otherwise ?? [], source, target, ctx);
    ctx.bus.emit("skill_mimicked", { unitId: source.uid, skillId, targetId: target.uid });
    applyEffects(ctx.db.skill(skillId).effects, source, target, ctx);
  })),

  corrupt: (effect, _source, target, ctx) => {
    if (target.side !== "hero" || effect.amount <= 0) return;
    target.combat.corruption += effect.amount;
    ctx.bus.emit("corruption_gained", { targetId: target.uid, amount: effect.amount });
  },
};

// ─── Réactions aux coups ─────────────────────────────────────────

/** Un coup qui touche (pas un dégât sur la durée) : les statuts du porteur réagissent, s'il est encore debout. */
function onDamaged(target: Character, ctx: EffectContext): void {
  if (!target.alive) return;
  for (const s of [...target.combat.statuses]) applyEffects(ctx.db.status(s.dataId).onDamaged ?? [], target, target, ctx);
}

// ─── Riposte ─────────────────────────────────────────────────────

/** Une riposte ne déclenche pas d'autre riposte : pas de ping-pong entre deux porteurs. */
let riposting = false;

/** Le défenseur encore debout riposte contre un attaquant adverse, si un de ses statuts le prévoit. */
function riposte(defender: Character, attacker: Character, ctx: EffectContext): void {
  if (riposting || !defender.alive || !attacker.alive || defender.side === attacker.side) return;
  for (const s of [...defender.combat.statuses]) {
    const rule = ctx.db.status(s.dataId).riposte;
    if (!rule || (rule.against && !attacker.combat.statuses.some((x) => x.dataId === rule.against))) continue;
    riposting = true;
    try {
      ctx.bus.emit("riposte", { unitId: defender.uid, targetId: attacker.uid });
      applyEffects(rule.effects, defender, attacker, ctx);
    } finally {
      riposting = false;
    }
  }
}

// ─── Points d'entrée ─────────────────────────────────────────────

export function applyEffect(effect: Effect, source: Character, target: Character, ctx: EffectContext): void {
  // TypeScript ne relie pas `handlers[effect.type]` au type précis de `effect` : la table, elle, est vérifiée.
  (handlers[effect.type] as Handler<EffectType>)(effect, source, target, ctx);
}

export function applyEffects(effects: readonly Effect[], source: Character, target: Character, ctx: EffectContext): void {
  for (const e of effects) applyEffect(e, source, target, ctx);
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

/** À la mort d'un voleur, les objets volés reviennent dans l'inventaire de run (ce qui ne rentre pas est perdu). */
export function returnStolenItems(thief: Character, ctx: EffectContext): void {
  if (thief.combat.stolenItems.length === 0) return;
  const items = thief.combat.stolenItems;
  thief.combat.stolenItems = [];
  if (ctx.inventory) for (const s of items) ctx.inventory.add(ctx.db.item(s.itemId), s.qty);
  ctx.bus.emit("items_returned", { thiefId: thief.uid, items });
  ctx.bus.emit("inventory_changed", {});
}
