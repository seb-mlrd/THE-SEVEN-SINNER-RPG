// Menu du jeu, ouvert depuis le hall ou la carte : bestiaire, carte du gouffre, jalons, volume du son, retour à l'écran titre.
import Phaser from "phaser";
import { t } from "../core/i18n";
import { VOLUME_STEPS, audioSettings, setVolume, type AudioSettings } from "./audioSettings";
import { Dialog } from "./Dialog";
import { applyMusicVolume } from "./music";
import { milestoneList } from "./progressText";
import { session } from "./session";
import { playSfx } from "./sfx";
import { Button, COLORS, H, W, goTo, panel, text } from "./ui";

export interface GameMenuOptions {
  /** Scène d'où le menu est ouvert : le bestiaire y ramène. */
  from: "HallScene" | "MapScene";
  /** Héros sélectionné au hall, rendu au retour du bestiaire. */
  hero?: string;
}

const DEPTH = 60;
const WIDTH = 240;
const PAD = 12;
const BUTTON_H = 22;
const STEP = BUTTON_H + 6;
const SEG_W = 8, SEG_GAP = 2;

export class GameMenu {
  private readonly scene: Phaser.Scene;
  private readonly parts: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene, opts: GameMenuOptions) {
    this.scene = scene;
    const height = PAD + 20 + STEP * 3 + 8 + 20 * 2 + 10 + STEP * 2 + PAD - 6;
    const left = (W - WIDTH) / 2, top = Math.round((H - height) / 2);
    // Le voile intercepte les clics destinés à la scène dessous ; un clic dessus ferme le menu.
    this.add(scene.add.rectangle(0, 0, W, H, 0x000000, 0.65).setOrigin(0).setInteractive().on("pointerdown", () => this.close()));
    this.add(panel(scene, left, top, WIDTH, height).setInteractive()); // bloque les clics sous le cadre
    this.add(text(scene, W / 2, top + PAD, t("menu.title"), { size: 12, origin: 0.5, originY: 0, color: COLORS.gold }));

    const bx = left + PAD, bw = WIDTH - PAD * 2;
    let y = top + PAD + 20;
    this.add(new Button(scene, bx, y, bw, BUTTON_H, t("menu.bestiary"), () => {
      this.close();
      goTo(scene, "BestiaryScene", { back: opts.from, hero: opts.hero });
    }));
    y += STEP;
    this.add(new Button(scene, bx, y, bw, BUTTON_H, t("menu.worldMap"), () => {
      this.close();
      goTo(scene, "WorldMapScene", { back: opts.from, hero: opts.hero });
    }));
    y += STEP;
    this.add(new Button(scene, bx, y, bw, BUTTON_H, t("menu.milestones"), () => {
      this.close();
      new Dialog(scene, {
        title: t("hall.milestonesTitle"), body: milestoneList(session.db, session.state), width: 460,
        buttons: [{ label: t("menu.close"), onClick: () => {} }],
      });
    }));
    y += STEP + 8;
    this.volumeRow(bx, y, bw, "music");
    y += 20;
    this.volumeRow(bx, y, bw, "sfx");
    y += 20 + 10;
    this.add(new Button(scene, bx, y, bw, BUTTON_H, t("menu.title_screen"), () => {
      this.close();
      session.save();
      goTo(scene, "BootScene");
    }));
    y += STEP;
    this.add(new Button(scene, bx, y, bw, BUTTON_H, t("menu.close"), () => this.close()));

    for (const p of this.parts) (p as Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Depth).setDepth(DEPTH);
  }

  /** Une ligne de réglage : libellé, « − », jauge en segments, « + ». */
  private volumeRow(x: number, y: number, w: number, kind: keyof AudioSettings): void {
    const scene = this.scene;
    this.add(text(scene, x, y + 4, t(`menu.volume.${kind}`), { size: 9, color: COLORS.text }));
    const gaugeW = VOLUME_STEPS * (SEG_W + SEG_GAP) - SEG_GAP;
    const plusX = x + w - 18;
    const gaugeX = plusX - 4 - gaugeW;
    const minusX = gaugeX - 4 - 18;
    const segments = Array.from({ length: VOLUME_STEPS }, (_, i) =>
      this.add(scene.add.rectangle(gaugeX + i * (SEG_W + SEG_GAP), y + 4, SEG_W, 10, COLORS.highlight).setOrigin(0)));
    const refresh = () => {
      const v = audioSettings()[kind];
      segments.forEach((s, i) => s.setFillStyle(i < v ? COLORS.highlight : COLORS.barBack));
    };
    const change = (d: number) => {
      setVolume(kind, audioSettings()[kind] + d);
      if (kind === "music") applyMusicVolume();
      else playSfx(scene, "hit_physical"); // un aperçu du nouveau volume
      refresh();
    };
    this.add(new Button(scene, minusX, y + 1, 18, 16, "−", () => change(-1), 9));
    this.add(new Button(scene, plusX, y + 1, 18, 16, "+", () => change(1), 9));
    refresh();
  }

  private add<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.parts.push(o);
    return o;
  }

  close(): void {
    for (const p of this.parts) p.destroy();
    this.parts.length = 0;
  }
}
