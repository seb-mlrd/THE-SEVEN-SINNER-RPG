// Fin d'un combat et noms affichés : reporte le résultat dans l'état (via core/) et prépare l'écran suivant.
import type { Character } from "../../core/Character";
import type { CombatManager } from "../../core/combat/CombatManager";
import { t } from "../../core/i18n";
import { combatRewards, failRun, storeCombatResult } from "../../core/run";
import type { MonsterData } from "../../core/types";
import { corruptionLines } from "../corruptionText";
import type { HallReport, ReportSection } from "../ReportDialog";
import { progressSections } from "../progressText";
import type { RoomSceneData } from "../RoomScene";
import { session } from "../session";
import { COLORS } from "../ui";

/** Noms affichés : « Gobelin thésauriseur 1 », « Gobelin thésauriseur 2 » quand plusieurs unités portent le même nom. */
export function unitNames(units: readonly Character[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const u of units) counts.set(u.name, (counts.get(u.name) ?? 0) + 1);
  const seen = new Map<string, number>();
  const names = new Map<string, string>();
  for (const u of units) {
    const n = (seen.get(u.name) ?? 0) + 1;
    seen.set(u.name, n);
    names.set(u.uid, (counts.get(u.name) ?? 0) > 1 ? `${u.name} ${n}` : u.name);
  }
  return names;
}

/** Nom d'un renfort arrivé en cours de combat : numéroté après ceux qui portent déjà son nom. */
export function summonedName(names: ReadonlyMap<string, string>, unit: Character): string {
  const same = [...names.values()].filter((n) => n === unit.name || n.startsWith(`${unit.name} `)).length;
  return same > 0 ? `${unit.name} ${same + 1}` : unit.name;
}

export type CombatExit = { scene: "RoomScene"; data: RoomSceneData } | { scene: "HallScene"; data: { report: HallReport } };

/** Combat terminé : PV, Corruption et récompenses (victoire) ou défaite (retour au hall, avec son compte rendu). */
export function endCombat(cm: CombatManager, nodeId: string, heroes: readonly Character[]): CombatExit {
  const { db, state } = session;
  const corruption = storeCombatResult(db, state, heroes);
  if (cm.result === "victory") {
    const rewards = combatRewards(db, state, nodeId, cm.fallen.map((u) => u.data.id));
    const bossId = cm.fallen.find((u) => u.side === "enemy" && (u.data as MonsterData).tier === "boss")?.data.id;
    return { scene: "RoomScene", data: { nodeId, content: { kind: "rewards", rewards, bossId, notes: corruptionLines(db, state, corruption) } } };
  }
  const defeat = failRun(db, state);
  session.save();
  const sections: ReportSection[] = [
    { heading: t("report.corruption"), color: COLORS.blood, lines: corruptionLines(db, state, corruption) },
    { heading: t("report.loot"), color: COLORS.gold, lines: defeat.goldKept > 0 ? [t("hall.defeatGold", { gold: defeat.goldKept })] : [] },
    ...progressSections(db, state, defeat.levelUps, defeat.milestones),
  ];
  return { scene: "HallScene", data: { report: { title: t("hall.defeat.title"), intro: t("hall.defeat.text"), sections } } };
}
