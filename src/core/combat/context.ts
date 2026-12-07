import type { Character } from "../Character";
import type { Db } from "../db";
import type { EventBus } from "../events";
import type { Inventory } from "../Inventory";
import type { Rng } from "../rng";
import type { Lines } from "./targeting";

/** Ce dont les règles ont besoin pour s'appliquer. */
export interface EffectContext {
  db: Db;
  rng: Rng;
  bus: EventBus;
  inventory?: Inventory; // inventaire de run (objets, vol)
  lines?: Lines;         // les deux lignes du combat (déplacements) ; absent hors combat
  /** Fait entrer un monstre dans le combat, dans le camp de `source` ; null s'il n'y a plus de place. */
  summon?: (source: Character, monsterId: string) => Character | null;
}
