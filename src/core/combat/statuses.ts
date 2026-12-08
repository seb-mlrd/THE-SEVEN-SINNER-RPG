// Pose, cumul et traitement des statuts (DESIGN.md § 7).
import type { Character } from "../Character";
import type { StatusEffectData } from "../types";
import type { EffectContext } from "./context";
import { computeDamage } from "./damage";
import { receiveHeal } from "./effects";

/**
 * Pose un statut. Cumulable : +1 pile jusqu'à maxStacks, la durée repart et la puissance devient celle du dernier lanceur.
 * Non cumulable : le nouveau statut remplace l'ancien.
 */
export function addStatus(target: Character, data: StatusEffectData, turns: number, power: number, sourceId: string, ctx: EffectContext): void {
  const existing = target.combat.statuses.find((s) => s.dataId === data.id);
  if (existing && data.stackable) {
    existing.stacks = Math.min(existing.stacks + 1, data.maxStacks ?? Infinity);
    existing.turnsLeft = turns;
    existing.power = power;
    existing.sourceId = sourceId;
  } else {
    target.combat.statuses = target.combat.statuses.filter((s) => s.dataId !== data.id);
    target.combat.statuses.push({ dataId: data.id, turnsLeft: turns, stacks: 1, power, sourceId });
  }
  const applied = target.combat.statuses.find((s) => s.dataId === data.id)!;
  target.clampResources();
  ctx.bus.emit("status_applied", { sourceId, targetId: target.uid, statusId: data.id, stacks: applied.stacks, turnsLeft: applied.turnsLeft });
}

/** Retire les statuts néfastes, sauf les permanents (règles de boss). */
export function cleanse(target: Character, ctx: EffectContext): void {
  const removable = (s: { dataId: string }) => { const d = ctx.db.status(s.dataId); return d.harmful && !d.permanent; };
  const removed = target.combat.statuses.filter(removable);
  target.combat.statuses = target.combat.statuses.filter((s) => !removable(s));
  for (const s of removed) ctx.bus.emit("status_removed", { targetId: target.uid, statusId: s.dataId });
}

export function isStunned(unit: Character, ctx: EffectContext): boolean {
  return unit.combat.statuses.some((s) => ctx.db.status(s.dataId).kind === "stun");
}

/** Charmé : il se bat pour l'autre camp (ses tours sont joués par l'IA). */
export function hasCharm(unit: Character, ctx: EffectContext): boolean {
  return unit.combat.statuses.some((s) => ctx.db.status(s.dataId).kind === "charm");
}

export function isTaunting(unit: Character, ctx: EffectContext): boolean {
  return unit.combat.statuses.some((s) => ctx.db.status(s.dataId).kind === "taunt");
}

/**
 * Début du tour d'une unité : dégâts et soins sur la durée, décompte, puis étourdissement.
 * Renvoie true si l'unité doit passer son tour (étourdie au début du tour).
 */
export function tickStatuses(unit: Character, ctx: EffectContext): { skipTurn: boolean } {
  const stunned = isStunned(unit, ctx);
  for (const s of [...unit.combat.statuses]) {
    if (!unit.alive) break;
    const data = ctx.db.status(s.dataId);
    const amount = s.power * s.stacks;
    if (data.kind === "dot" && amount > 0) {
      const type = data.damageType ?? "physical";
      const dmg = computeDamage(amount, unit.getStat(type === "physical" ? "defense" : "magicRes"));
      unit.combat.hp = Math.max(0, unit.combat.hp - dmg);
      ctx.bus.emit("damage", { sourceId: s.sourceId, targetId: unit.uid, amount: dmg, damageType: type, statusId: s.dataId });
    } else if (data.kind === "hot" && amount > 0) {
      receiveHeal(unit, Math.round(amount), s.sourceId, ctx, s.dataId);
    }
    if (!data.permanent) s.turnsLeft--;
  }
  const expired = unit.combat.statuses.filter((s) => s.turnsLeft <= 0);
  unit.combat.statuses = unit.combat.statuses.filter((s) => s.turnsLeft > 0);
  for (const s of expired) ctx.bus.emit("status_removed", { targetId: unit.uid, statusId: s.dataId });
  unit.clampResources();
  return { skipTurn: stunned && unit.alive };
}
