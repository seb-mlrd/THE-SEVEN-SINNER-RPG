// Compte rendu en arrivant au hall (fin de donjon, défaite) : une phrase d'ambiance,
// puis des sections courtes, chacune sous un titre de sa couleur (péché, butin, progression, jalons, Corruption).
import Phaser from "phaser";
import { Button, COLORS, H, W, panel, text } from "./ui";

export interface ReportSection {
  heading: string;
  color: string;      // couleur du titre et de la puce
  lines: string[];
}

/** Compte rendu passé au hall par la scène qui y ramène. */
export interface HallReport {
  title: string;
  intro: string;
  sections: ReportSection[];
}

const DEPTH = 50;
const WIDTH = 440;
const PAD = 14;
const BUTTON_W = 120, BUTTON_H = 22;

export function showReport(scene: Phaser.Scene, report: HallReport, closeLabel: string): void {
  const parts: Phaser.GameObjects.GameObject[] = [];
  const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { parts.push(o); return o; };
  const left = (W - WIDTH) / 2, wrap = WIDTH - PAD * 2 - 10;

  // On mesure d'abord tout le texte à y = 0, puis on décale l'ensemble pour centrer le cadre.
  let y = 0;
  const title = add(text(scene, W / 2, y, report.title, { size: 12, origin: 0.5, originY: 0, color: COLORS.gold }));
  y += title.height + 6;
  const intro = add(text(scene, W / 2, y, report.intro, { size: 8, origin: 0.5, originY: 0, color: COLORS.dim, wrap: WIDTH - PAD * 2 }).setAlign("center"));
  y += intro.height + 10;
  for (const section of report.sections.filter((s) => s.lines.length > 0)) {
    const rule = add(scene.add.rectangle(left + PAD, y + 5, WIDTH - PAD * 2, 1, Phaser.Display.Color.HexStringToColor(section.color).color, 0.35).setOrigin(0, 0.5));
    const heading = add(text(scene, left + PAD, y, section.heading.toUpperCase(), { size: 8, color: section.color }));
    rule.setX(left + PAD + heading.width + 6).setSize(WIDTH - PAD * 2 - heading.width - 6, 1);
    y += heading.height + 3;
    for (const line of section.lines) {
      add(text(scene, left + PAD, y, "•", { size: 9, color: section.color }));
      const l = add(text(scene, left + PAD + 10, y, line, { size: 9, color: COLORS.text, wrap }).setLineSpacing(2));
      y += l.height + 3;
    }
    y += 7;
  }
  const height = PAD + y + 4 + BUTTON_H + PAD;
  const top = Math.max(4, Math.round((H - height) / 2));
  for (const p of parts) (p as Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform).y += top + PAD;

  const veil = scene.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setInteractive().setDepth(DEPTH);
  const box = panel(scene, left, top, WIDTH, height).setDepth(DEPTH);
  for (const p of parts) (p as Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth).setDepth(DEPTH + 1);
  const close = new Button(scene, (W - BUTTON_W) / 2, top + height - PAD - BUTTON_H, BUTTON_W, BUTTON_H, closeLabel, () => {
    for (const p of [...parts, veil, box, close]) p.destroy();
  }).setDepth(DEPTH + 1);
}
