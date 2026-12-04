// Barre d'ordre des tours, en haut de l'écran : les unités qui vont jouer ce round, l'unité active en tête.
import Phaser from "phaser";
import type { Character } from "../../core/Character";
import { COLORS, FONT, W, fitOneLine } from "../ui";

const CHIP_W = 52;
const CHIP_H = 14;
const GAP = 4;
const HERO_COLOR = 0x6b8fb5;
const ENEMY_COLOR = 0xa33a32;

export class TurnOrderBar {
  private readonly scene: Phaser.Scene;
  private readonly y: number;
  private chips: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene, y: number) {
    this.scene = scene;
    this.y = y;
  }

  /** `order` vient de CombatManager.turnOrder() : la scène ne calcule rien. */
  render(order: readonly Character[], active: Character | null, nameOf: (uid: string) => string): void {
    for (const c of this.chips) c.destroy();
    this.chips = [];
    const total = order.length * CHIP_W + Math.max(0, order.length - 1) * GAP;
    let x = (W - total) / 2;
    for (const unit of order) {
      const isActive = unit === active;
      const color = unit.side === "hero" ? HERO_COLOR : ENEMY_COLOR;
      const bg = this.scene.add.rectangle(x, this.y, CHIP_W, CHIP_H, isActive ? 0x3a2f22 : 0x000000, isActive ? 0.95 : 0.6)
        .setOrigin(0)
        .setStrokeStyle(isActive ? 2 : 1, isActive ? COLORS.highlight : color);
      const marker = this.scene.add.rectangle(x + 1, this.y + 1, 3, CHIP_H - 2, color).setOrigin(0);
      const label = this.scene.add.text(x + CHIP_W / 2 + 2, this.y + CHIP_H / 2, "", {
        fontFamily: FONT, fontSize: "8px", color: isActive ? COLORS.gold : COLORS.text,
      }).setOrigin(0.5);
      label.setText(nameOf(unit.uid));
      fitOneLine(label, nameOf(unit.uid), CHIP_W - 8);
      this.chips.push(bg, marker, label);
      x += CHIP_W + GAP;
    }
  }
}
