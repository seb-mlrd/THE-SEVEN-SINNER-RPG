// Génération des combats selon le budget de menace (DESIGN.md § 4).
import type { Db } from "../db";
import type { Rng } from "../rng";
import type { MonsterData } from "../types";

export function threatBudget(db: Db, dungeon: number, floor: number, elite = false): number {
  const t = db.rules.threat;
  const budget = t.base + t.perDungeon * (dungeon - 1) + t.perFloor * (floor - 1);
  return elite ? budget * t.eliteMultiplier : budget;
}

/** Monstres qu'un donjon de ce péché peut tirer ; tous les monstres normaux si le péché n'en a pas encore. */
export function monsterPool(db: Db, sinId: string | undefined): MonsterData[] {
  const normal = [...db.monsters.values()].filter((m) => m.tier === "normal");
  const themed = normal.filter((m) => m.sin === sinId);
  return themed.length > 0 ? themed : normal;
}

/**
 * Chaque monstre doit pouvoir se tenir dans ses positions : pour tout k, au plus k monstres
 * peuvent exiger de se battre dans les k premières positions (ex. un seul Mimique, qui ne se bat qu'en position 1).
 */
export function fitsPositions(group: readonly MonsterData[]): boolean {
  for (let k = 1; k <= 4; k++) {
    if (group.filter((m) => Math.max(...m.positions) <= k).length > k) return false;
  }
  return true;
}

/** Ordre des positions : ceux qui se battent devant d'abord (index 0 = position 1). */
export function orderByPosition(group: readonly MonsterData[]): MonsterData[] {
  const front = (m: MonsterData) => Math.min(...m.positions);
  const back = (m: MonsterData) => Math.max(...m.positions);
  return [...group].sort((a, b) => front(a) - front(b) || back(a) - back(b));
}

/**
 * Tire des monstres du péché jusqu'à épuiser le budget (4 au maximum, 1 au minimum),
 * sans dépasser les places disponibles à leurs positions.
 * Renvoie les ids dans l'ordre des positions (index 0 = position 1).
 */
export function generateEncounter(db: Db, rng: Rng, budget: number, sinId?: string): string[] {
  const pool = monsterPool(db, sinId);
  if (pool.length === 0) throw new Error("Aucun monstre normal dans les données");
  const max = db.rules.threat.maxEnemies;
  const picked: MonsterData[] = [];
  let remaining = budget;
  while (picked.length < max) {
    const options = pool.filter((m) => m.threatCost <= remaining && fitsPositions([...picked, m]));
    if (options.length === 0) break;
    const m = rng.pick(options);
    picked.push(m);
    remaining -= m.threatCost;
  }
  if (picked.length === 0) picked.push([...pool].sort((a, b) => a.threatCost - b.threatCost)[0]);
  return orderByPosition(picked).map((m) => m.id);
}

/** Boss du donjon : le péché associé à ce numéro de donjon, s'il a un boss conçu. */
export function bossForDungeon(db: Db, dungeon: number): string | null {
  const per = db.rules.dungeonsPerSin;
  if (dungeon % per !== 0) return null;
  const sin = db.sins[dungeon / per - 1];
  return sin?.bossId ?? null;
}

/** Péché à venir pour un numéro de donjon (le prochain donjon boss). */
export function sinForDungeon(db: Db, dungeon: number) {
  return db.sins[Math.ceil(dungeon / db.rules.dungeonsPerSin) - 1] ?? null;
}
