// Bestiaire du hall : les monstres déjà affrontés, rangés par péché, dans l'ordre des donjons.
import type { Db } from "./db";
import type { GameState } from "./GameState";
import type { MonsterData, SinData } from "./types";

export interface BestiaryGroup {
  sin: SinData | null;       // null : monstres sans péché
  monsters: MonsterData[];   // les plus faibles d'abord, le boss en dernier
}

/** Inscrit au bestiaire les monstres rencontrés en combat (une seule fois chacun). */
export function recordSeen(state: GameState, monsterIds: readonly string[]): void {
  const seen = (state.bestiary ??= []);
  for (const id of monsterIds) if (!seen.includes(id)) seen.push(id);
}

/** Tous les péchés, chacun avec ses monstres déjà affrontés (éventuellement aucun). */
export function bestiaryGroups(db: Db, state: GameState): BestiaryGroup[] {
  const seen = new Set(state.bestiary ?? []);
  const all = [...db.monsters.values()].filter((m) => seen.has(m.id));
  const order = (a: MonsterData, b: MonsterData) =>
    Number(a.tier === "boss") - Number(b.tier === "boss") || a.threatCost - b.threatCost || a.name.localeCompare(b.name, "fr");
  const groups: BestiaryGroup[] = db.sins.map((sin) => ({ sin, monsters: all.filter((m) => m.sin === sin.id).sort(order) }));
  const loose = all.filter((m) => !m.sin || !db.sins.some((s) => s.id === m.sin)).sort(order);
  if (loose.length > 0) groups.push({ sin: null, monsters: loose });
  return groups;
}
