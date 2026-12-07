// Prologue, affiché à « Nouvelle partie » : quelques écrans de texte, un clic pour avancer, « Passer » pour aller au hall.
import Phaser from "phaser";
import { t, variantCount } from "../core/i18n";
import { Button, COLORS, H, W, text } from "./ui";

export class PrologueScene extends Phaser.Scene {
  private page = 1;
  private count = 0;
  private body!: Phaser.GameObjects.Text;

  constructor() {
    super("PrologueScene");
  }

  create(): void {
    this.page = 1;
    this.count = variantCount("prologue");
    this.body = text(this, W / 2, H / 2 - 10, "", { size: 10, origin: 0.5, wrap: 460 }).setAlign("center").setLineSpacing(4);
    text(this, W / 2, H - 40, t("prologue.next"), { size: 8, origin: 0.5, color: COLORS.dim });
    new Button(this, W - 88, H - 30, 80, 22, t("prologue.skip"), () => this.toHall(), 9);
    // Un clic hors du bouton « Passer » avance d'un écran.
    this.input.on("pointerdown", (_: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0) this.advance();
    });
    this.show();
  }

  private show(): void {
    this.body.setText(t(`prologue.${this.page}`)).setAlpha(0);
    this.tweens.add({ targets: this.body, alpha: 1, duration: 600 });
  }

  private advance(): void {
    if (this.page >= this.count) { this.toHall(); return; }
    this.page++;
    this.show();
  }

  private toHall(): void {
    this.scene.start("HallScene", {});
  }
}
