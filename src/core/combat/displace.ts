// Déplacements (DESIGN.md § 7) : pousser une unité vers l'arrière ou la tirer vers l'avant de sa ligne.
import type { Character } from "../Character";
import type { Effect, MonsterData, Position } from "../types";
import type { EffectContext } from "./context";
import { lineOf } from "./targeting";

type DisplaceEffect = Extract<Effect, { type: "push" | "pull" }>;

/** Index d'arrivée (0 = position 1), borné à la ligne : on ne sort jamais des positions occupées. */
export function displacedIndex(from: number, effect: DisplaceEffect, lineLength: number): number {
  const delta = effect.type === "push" ? effect.distance : -effect.distance;
  return Math.max(0, Math.min(lineLength - 1, from + delta));
}

/**
 * Déplace la cible dans sa ligne ; les unités dépassées se décalent d'une case.
 * Sans effet hors combat, sur une unité morte ou immobile, ou si la chance est ratée.
 */
export function displace(effect: DisplaceEffect, source: Character, target: Character, ctx: EffectContext): void {
  const lines = ctx.lines;
  if (!lines || !target.alive) return;
  const line = lineOf(lines, target);
  const from = line.indexOf(target);
  if (from < 0) return;
  if ((target.data as Partial<MonsterData>).immovable || (effect.chance !== undefined && !ctx.rng.chance(effect.chance))) {
    ctx.bus.emit("displace_resisted", { targetId: target.uid });
    return;
  }
  const to = displacedIndex(from, effect, line.length);
  if (to === from) return;
  line.splice(from, 1);
  line.splice(to, 0, target);
  ctx.bus.emit("unit_displaced", { sourceId: source.uid, targetId: target.uid, from: (from + 1) as Position, to: (to + 1) as Position });
  ctx.bus.emit("positions_changed", { heroIds: lines.heroes.map((u) => u.uid), enemyIds: lines.enemies.map((u) => u.uid) });
}
