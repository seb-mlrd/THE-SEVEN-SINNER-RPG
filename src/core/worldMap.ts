// Carte du gouffre : tout le parcours du jeu, péché par péché, jusqu'au Manoir.
import type { Db } from "./db";
import { bossForDungeon, type RouteStep } from "./dungeon/encounters";
import type { SinData } from "./types";

export interface WorldSin {
  sin: SinData;
  steps: RouteStep[];   // ses donjons, le dernier étant celui du boss
  reached: boolean;     // l'équipe est déjà descendue dans au moins un de ses donjons, ou s'apprête à le faire
}

/** Chaque péché dans l'ordre des donjons, avec l'état de ses donjons vu depuis le prochain donjon à faire. */
export function worldRoute(db: Db, nextDungeon: number): WorldSin[] {
  const per = db.rules.dungeonsPerSin;
  return db.sins.map((sin, i) => {
    const first = i * per + 1;
    const steps = Array.from({ length: per }, (_, j): RouteStep => {
      const dungeon = first + j;
      const status = dungeon < nextDungeon ? "cleared" : dungeon === nextDungeon ? "next" : "later";
      return { dungeon, status, bossId: bossForDungeon(db, dungeon) };
    });
    return { sin, steps, reached: nextDungeon >= first };
  });
}

/** Le Manoir s'ouvre quand tous les donjons des sept péchés sont finis. */
export function manorOpen(db: Db, nextDungeon: number): boolean {
  return nextDungeon > db.sins.length * db.rules.dungeonsPerSin;
}
