// Infobulle d'une unité survolée en combat : description du monstre, explication de ses statuts, intention.
import type { Character } from "../../core/Character";
import type { CombatManager } from "../../core/combat/CombatManager";
import type { Db } from "../../core/db";
import type { MonsterData } from "../../core/types";
import { intentTooltipLines } from "./intentText";

export function unitInfoBody(db: Db, cm: CombatManager, unit: Character, name: (uid: string) => string): string {
  const intent = unit.side === "enemy" ? cm.intents().find((i) => i.unitId === unit.uid) : undefined;
  const statuses = unit.combat.statuses
    .map((s) => db.status(s.dataId))
    .filter((d) => d.description)
    .map((d) => `${d.name} : ${d.description}`);
  return [
    unit.side === "enemy" ? (unit.data as MonsterData).description ?? "" : "",
    statuses.join("\n"),
    intent ? intentTooltipLines(db, intent, name).join("\n") : "",
  ].filter((l) => l !== "").join("\n\n");
}
