// Fenêtre modale : un voile qui bloque les clics, un titre, un texte et des boutons (accueil, confirmation, compte rendu).
import Phaser from "phaser";
import { Button, COLORS, H, W, panel, text } from "./ui";

export interface DialogButton {
  label: string;
  onClick: () => void;
}

export interface DialogOptions {
  title: string;
  body: string;
  buttons: DialogButton[];
  width?: number;
}

const DEPTH = 50;
const PAD = 14;
const BUTTON_W = 120;
const BUTTON_H = 22;

export class Dialog {
  private readonly parts: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene, opts: DialogOptions) {
    const width = opts.width ?? 420;
    // Le voile est interactif : il intercepte les clics destinés à ce qui est dessous.
    const veil = scene.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setInteractive();
    const title = text(scene, W / 2, 0, opts.title, { size: 12, origin: 0.5, originY: 0, color: COLORS.gold, wrap: width - PAD * 2 }).setAlign("center");
    const body = text(scene, W / 2, 0, opts.body, { size: 9, origin: 0.5, originY: 0, wrap: width - PAD * 2 }).setAlign("center");
    body.setLineSpacing(3);
    const height = PAD + title.height + 10 + body.height + 14 + BUTTON_H + PAD;
    const top = Math.round((H - height) / 2);
    const box = panel(scene, (W - width) / 2, top, width, height);
    title.setY(top + PAD);
    body.setY(title.y + title.height + 10);
    this.parts.push(veil, box, title, body);

    const rowW = opts.buttons.length * BUTTON_W + (opts.buttons.length - 1) * 10;
    opts.buttons.forEach((b, i) => {
      const x = (W - rowW) / 2 + i * (BUTTON_W + 10);
      this.parts.push(new Button(scene, x, top + height - PAD - BUTTON_H, BUTTON_W, BUTTON_H, b.label, () => {
        this.close();
        b.onClick();
      }));
    });
    // Le voile et le cadre sont créés après la mesure du texte : ils passent dessous grâce à la profondeur.
    veil.setDepth(DEPTH);
    box.setDepth(DEPTH);
    for (const p of this.parts.slice(2)) (p as Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth).setDepth(DEPTH + 1);
  }

  close(): void {
    for (const p of this.parts) p.destroy();
    this.parts.length = 0;
  }
}
