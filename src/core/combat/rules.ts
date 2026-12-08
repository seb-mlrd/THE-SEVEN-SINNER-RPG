// Règles de combat posées par des monstres (boss) à des moments donnés : début du combat, début de chaque round.
// Les cibles sont décrites en données (`RuleTarget`) ; « topDamageFoe » vise l'adversaire qui a fait le plus de dégâts au round précédent.
import type { Character } from "../Character";
import type { MonsterData, RuleTarget, TriggeredEffects } from "../types";
import type { EffectContext } from "./context";
import { applyEffects } from "./effects";
import type { Lines } from "./targeting";

/** Dégâts infligés par chaque unité pendant le round en cours (statuts compris, attribués à leur lanceur). */
export class DamageTally {
  private current = new Map<string, number>();
  private last = new Map<string, number>();

  record(sourceId: string, amount: number): void {
    if (amount > 0) this.current.set(sourceId, (this.current.get(sourceId) ?? 0) + amount);
  }

  /** Nouveau round : le round qui s'achève devient « le round précédent ». */
  roll(): void {
    this.last = this.current;
    this.current = new Map();
  }

  lastRound(uid: string): number {
    return this.last.get(uid) ?? 0;
  }
}

/** Unités visées par une règle, du point de vue de son porteur. */
export function ruleTargets(lines: Lines, owner: Character, target: RuleTarget, tally: DamageTally): Character[] {
  const allies = owner.side === "hero" ? lines.heroes : lines.enemies;
  const foes = owner.side === "hero" ? lines.enemies : lines.heroes;
  switch (target) {
    case "self": return [owner];
    case "allies": return [...allies];
    case "foes": return [...foes];
    case "topDamageFoe": {
      // Le plus de dégâts au round précédent ; le premier dans la ligne en cas d'égalité ; personne si aucun dégât.
      let best: Character | null = null;
      for (const f of foes) if (f.alive && tally.lastRound(f.uid) > 0 && (!best || tally.lastRound(f.uid) > tally.lastRound(best.uid))) best = f;
      return best ? [best] : [];
    }
  }
}

/** Applique la règle d'un moment donné (début de combat ou de round) de chaque ennemi vivant. */
export function applyRules(lines: Lines, key: "onCombatStart" | "onRoundStart", tally: DamageTally, ctx: EffectContext): void {
  for (const unit of [...lines.enemies]) {
    const rule: TriggeredEffects | undefined = (unit.data as Partial<MonsterData>)[key];
    if (!rule || !unit.alive) continue;
    for (const target of ruleTargets(lines, unit, rule.target, tally)) applyEffects(rule.effects, unit, target, ctx);
  }
}
