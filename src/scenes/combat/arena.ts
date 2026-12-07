// Décor du combat : fond de la salle et phrase d'entrée dans le journal.
import type Phaser from "phaser";
import { findNode } from "../../core/dungeon/MapGenerator";
import { sinForDungeon } from "../../core/dungeon/encounters";
import { roomVariant } from "../../core/flavor";
import { hasText, t, variantCount } from "../../core/i18n";
import { runMap } from "../../core/run";
import { addBackground } from "../backgrounds";
import { session } from "../session";
import { COLORS, H, W } from "../ui";
import { FEET_Y } from "./UnitView";

/** Fond de la salle selon le péché du donjon ; à défaut, un fond uni avec une ligne de sol. `barTop` : haut de la barre d'actions. */
export function drawArena(scene: Phaser.Scene, nodeId: string, barTop: number): void {
  const { db, state } = session;
  const run = state.run!;
  const roomType = findNode(runMap(db, run), nodeId).type;
  if (addBackground(scene, sinForDungeon(db, run.dungeon)?.id, roomType, FEET_Y - 4)) {
    scene.add.rectangle(0, 0, W, H, 0x000000, 0.25).setOrigin(0); // voile qui assombrit le fond
  } else {
    scene.add.rectangle(0, 0, W, barTop, 0x120f12).setOrigin(0);
    scene.add.rectangle(0, FEET_Y + 1, W, 1, COLORS.border).setOrigin(0);
  }
}

/** Phrase d'entrée dans le journal : celle du boss s'il y en a un, sinon une variante tirée avec la seed. */
export function introLine(nodeId: string, enemyIds: readonly string[]): string {
  const boss = enemyIds.find((id) => hasText(`monster.${id}.intro`));
  if (boss) return t(`monster.${boss}.intro`);
  const n = roomVariant(session.state.run!, nodeId, "combat_intro", variantCount("combat.intro"));
  return n > 0 ? t(`combat.intro.${n}`) : "";
}
