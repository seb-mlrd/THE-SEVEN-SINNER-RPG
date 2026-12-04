// Journal de combat : les dernières lignes, en bas à droite.
import Phaser from "phaser";
import { COLORS, FONT, panel } from "../ui";

export class CombatLog {
  private readonly lines: string[] = [];
  private readonly label: Phaser.GameObjects.Text;
  private readonly maxHeight: number;

  constructor(scene: Phaser.Scene, x: number, y: number, w: number, h: number) {
    panel(scene, x, y, w, h);
    this.maxHeight = h - 8;
    this.label = scene.add.text(x + 4, y + 4, "", { fontFamily: FONT, fontSize: "8px", color: COLORS.dim, wordWrap: { width: w - 8 }, lineSpacing: 1 });
  }

  push(line: string): void {
    this.lines.push(line);
    this.label.setText(this.lines.join("\n"));
    // Les lignes longues passent à la ligne : on retire les plus anciennes tant que le texte déborde.
    while (this.lines.length > 1 && this.label.height > this.maxHeight) {
      this.lines.shift();
      this.label.setText(this.lines.join("\n"));
    }
  }
}
