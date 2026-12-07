// Jalons et bonus permanents du hall (méta-progression, DESIGN.md § 3).
import type { Db } from "./db";
import type { GameState } from "./GameState";
import type { HallBonus, MilestoneCondition } from "./types";

type Records = NonNullable<GameState["records"]>;

export function records(state: GameState): Records {
  return (state.records ??= { dungeonsCleared: 0, flawlessDungeons: 0, defeats: 0 });
}

function progressOf(state: GameState, c: MilestoneCondition): number {
  if (c.type === "sinsDefeated") return state.defeatedSins.length;
  return records(state)[c.type];
}

/** Avancement d'un jalon, pour l'affichage. */
export function milestoneProgress(state: GameState, c: MilestoneCondition): { value: number; count: number } {
  return { value: Math.min(progressOf(state, c), c.count), count: c.count };
}

/** Enregistre les jalons nouvellement atteints ; renvoie leurs ids. */
export function checkMilestones(db: Db, state: GameState): string[] {
  const done = (state.milestones ??= []);
  const fresh = db.milestones.filter((m) => !done.includes(m.id) && progressOf(state, m.condition) >= m.condition.count).map((m) => m.id);
  done.push(...fresh);
  return fresh;
}

/** Somme des bonus d'un type apportés par les jalons atteints. */
export function hallBonus(db: Db, state: GameState, type: HallBonus["type"]): number {
  let total = 0;
  for (const m of db.milestones) {
    if (!state.milestones?.includes(m.id) || m.reward.type !== type) continue;
    total += m.reward.type === "shopOffers" ? m.reward.amount : m.reward.percent;
  }
  return total;
}
