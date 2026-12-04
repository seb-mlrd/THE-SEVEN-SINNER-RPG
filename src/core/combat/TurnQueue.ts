// Ordre des tours d'un round : speed + 1d4, du plus haut au plus bas.
import type { Character } from "../Character";
import type { Rng } from "../rng";

export interface Initiative {
  uid: string;
  roll: number;   // résultat du 1d4
  value: number;  // speed + roll
}

/**
 * Calcule l'ordre des tours. Les égalités gardent l'ordre d'entrée (héros puis ennemis, par position),
 * ce qui rend le résultat entièrement déterminé par la seed.
 */
export function rollInitiative(units: readonly Character[], rng: Rng): Initiative[] {
  const rolls = units.map((u, index) => {
    const roll = rng.int(1, 4);
    return { uid: u.uid, roll, value: u.getStat("speed") + roll, index };
  });
  rolls.sort((a, b) => b.value - a.value || a.index - b.index);
  return rolls.map(({ uid, roll, value }) => ({ uid, roll, value }));
}

export class TurnQueue {
  private order: string[] = [];

  /** Prépare un nouveau round ; renvoie l'ordre complet. */
  newRound(units: readonly Character[], rng: Rng): string[] {
    this.order = rollInitiative(units, rng).map((i) => i.uid);
    return [...this.order];
  }

  /** Prochaine unité encore valide (les morts sont ignorés), ou null si le round est fini. */
  next(isAlive: (uid: string) => boolean): string | null {
    while (this.order.length > 0) {
      const uid = this.order.shift()!;
      if (isAlive(uid)) return uid;
    }
    return null;
  }

  remaining(): readonly string[] {
    return this.order;
  }
}
