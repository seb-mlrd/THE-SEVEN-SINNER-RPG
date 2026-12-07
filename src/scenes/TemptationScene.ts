// Salle Tentation : le texte, les choix et « Passer son chemin » ; un héros à désigner si le choix en demande un.
// core/temptations applique le choix ; le compte rendu (objets, combat imprévu) passe par RoomScene.
import Phaser from "phaser";
import { corruptionOf } from "../core/corruption";
import { findHero } from "../core/GameState";
import { t } from "../core/i18n";
import { standingHeroes } from "../core/rooms";
import { needsHeroChoice, resolveTemptation } from "../core/temptations";
import { choiceLines, corruptionLines, hpLines } from "./corruptionText";
import { playMusic } from "./music";
import type { RoomSceneData } from "./RoomScene";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, W, panel, text } from "./ui";

export interface TemptationSceneData {
  nodeId: string;
  temptationId: string;
}

const BTN_W = 300;
const BTN_H = 24;
const BTN_STEP = 30;

export class TemptationScene extends Phaser.Scene {
  private data_!: TemptationSceneData;
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private tooltip!: Tooltip;
  private buttonsTop = 180;

  constructor() {
    super("TemptationScene");
  }

  create(data: TemptationSceneData): void {
    this.data_ = data;
    this.dynamic = [];
    this.tooltip = new Tooltip(this);
    playMusic(this, "dungeon");
    const temptation = session.db.temptation(data.temptationId);
    panel(this, 60, 30, W - 120, 300);
    text(this, W / 2, 44, temptation.title, { size: 14, origin: 0.5, originY: 0, color: COLORS.gold });
    const desc = text(this, W / 2, 66, temptation.text, { size: 9, origin: 0.5, originY: 0, wrap: W - 160 }).setAlign("center");
    this.buttonsTop = Math.max(140, desc.y + desc.height + 20);
    this.showChoices();
  }

  private clear(): void {
    this.tooltip.hide();
    for (const o of this.dynamic) o.destroy();
    this.dynamic = [];
  }

  private button(i: number, label: string, onClick: () => void): Button {
    const b = new Button(this, W / 2 - BTN_W / 2, this.buttonsTop + i * BTN_STEP, BTN_W, BTN_H, label, onClick, 9);
    this.dynamic.push(b);
    return b;
  }

  /** Les choix de la tentation, avec leur coût au survol, puis « Passer son chemin ». */
  private showChoices(): void {
    this.clear();
    const { db } = session;
    const temptation = db.temptation(this.data_.temptationId);
    temptation.choices.forEach((choice, i) => {
      const b = this.button(i, choice.label, () => (needsHeroChoice(choice) ? this.showHeroes(i) : this.resolve(i)));
      const y = this.buttonsTop + i * BTN_STEP;
      b.onHover(() => this.tooltip.show({ title: choice.label, body: choiceLines(db, choice).join("\n"), warning: null }, W / 2 + BTN_W / 2 + 4, y, 0, 0), () => this.tooltip.hide());
    });
    this.button(temptation.choices.length, t("temptation.pass"), () => this.resolve(null));
  }

  /** Le héros qui paie : un bouton par héros encore debout, avec sa Corruption. */
  private showHeroes(choiceIndex: number): void {
    this.clear();
    const { db, state } = session;
    const { max } = db.rules.corruption;
    this.dynamic.push(text(this, W / 2, this.buttonsTop - 16, t("temptation.chooseHero"), { size: 9, origin: 0.5, originY: 0, color: COLORS.gold }));
    const heroes = standingHeroes(state);
    heroes.forEach((uid, i) => {
      const hero = findHero(state, uid);
      const label = `${hero.firstName} — ${t("hall.corruption", { corruption: corruptionOf(state, uid), max })}`;
      this.button(i, label, () => this.resolve(choiceIndex, uid));
    });
    this.button(heroes.length, t("temptation.back"), () => this.showChoices());
  }

  private resolve(choiceIndex: number | null, heroUid?: string): void {
    const { db, state } = session;
    const { nodeId, temptationId } = this.data_;
    const result = resolveTemptation(db, state, nodeId, temptationId, choiceIndex, heroUid);
    const lines = [
      ...(result.gold > 0 ? [t("roomScene.gold", { gold: result.gold })] : []),
      ...hpLines(state, result.hp),
      ...corruptionLines(db, state, result.corruption),
    ];
    const data: RoomSceneData = {
      nodeId,
      content: {
        kind: "outcome",
        title: db.temptation(temptationId).title,
        desc: choiceIndex === null ? t("temptation.passed") : result.text,
        lines,
        items: result.items,
        enemyIds: result.enemyIds ?? undefined,
      },
    };
    this.scene.start("RoomScene", data);
  }
}
