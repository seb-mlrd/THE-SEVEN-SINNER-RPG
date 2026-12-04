// Infobulle générique (compétences en combat, objets au hall) : un titre, un corps, un avertissement en rouge.
import Phaser from "phaser";
import { COLORS, FONT, H, W } from "./ui";

export interface TooltipContent {
  title: string;
  body: string;
  /** Ligne rouge sous le corps (ex. pourquoi une compétence est grisée) ; null si rien à signaler. */
  warning: string | null;
}

const WIDTH = 236;
const PAD = 5;

export class Tooltip {
  private readonly container: Phaser.GameObjects.Container;
  private readonly bg: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.Text;
  private readonly body: Phaser.GameObjects.Text;
  private readonly warning: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.bg = scene.add.rectangle(0, 0, WIDTH, 10, 0x0e0c10, 0.95).setOrigin(0).setStrokeStyle(1, COLORS.highlight);
    const style = { fontFamily: FONT, fontSize: "8px", wordWrap: { width: WIDTH - PAD * 2 } };
    this.title = scene.add.text(PAD, PAD, "", { ...style, fontSize: "9px", color: COLORS.gold });
    this.body = scene.add.text(PAD, 0, "", { ...style, color: COLORS.text, lineSpacing: 1 });
    this.warning = scene.add.text(PAD, 0, "", { ...style, color: COLORS.blood });
    this.container = scene.add.container(0, 0, [this.bg, this.title, this.body, this.warning]).setDepth(100).setVisible(false);
  }

  /**
   * Affiche l'infobulle au point (x, y) : `originX`/`originY` disent quel coin s'y pose
   * (0 = gauche/haut, 1 = droite/bas). Elle reste toujours dans l'écran.
   */
  show(content: TooltipContent, x: number, y: number, originX: 0 | 1 = 0, originY: 0 | 1 = 1): void {
    this.title.setText(content.title);
    this.body.setText(content.body).setY(this.title.y + this.title.height + 3);
    let height = this.body.y + this.body.height;
    if (content.warning) {
      this.warning.setText(content.warning).setY(height + 4).setVisible(true);
      height = this.warning.y + this.warning.height;
    } else {
      this.warning.setVisible(false);
    }
    height += PAD;
    this.bg.setSize(WIDTH, height);
    const left = Math.max(4, Math.min(x - originX * WIDTH, W - WIDTH - 4));
    const top = Math.max(4, Math.min(y - originY * height, H - height - 4));
    this.container.setPosition(left, top).setVisible(true);
  }

  hide(): void {
    this.container.setVisible(false);
  }
}
