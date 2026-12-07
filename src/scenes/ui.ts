// Petits composants d'interface placeholder (rectangles + texte).
import Phaser from "phaser";
import type { Role, RoomType } from "../core/types";
import { playSfx } from "./sfx";

export const W = 640;
export const H = 360;
export const FONT = "monospace";

export const COLORS = {
  bg: 0x0b0a0c,
  panel: 0x17141a,
  panelLight: 0x231e27,
  border: 0x4a4038,
  text: "#d8cfc0",
  dim: "#8a8178",
  gold: "#c9a227",
  blood: "#a33a32",
  magic: "#8f7bd6",       // dégâts magiques
  statusDamage: "#c98a3b", // dégâts des statuts (poison, saignement, brûlure)
  heal: "#6fa86a",
  mana: "#4f6fa8",
  hpBar: 0x8e2f2a,
  manaBar: 0x3e5a8f,
  barBack: 0x2a2428,
  highlight: 0xc9a227,
  target: 0xd8cfc0,
};

export const ROLE_COLORS: Record<Role, number> = {
  tank: 0x5b6670,
  dps: 0x7a2e2e,
  healer: 0x8a7f5c,
  mage: 0x3f4a6b,
};
export const MONSTER_COLOR = 0x4e4136;
export const BOSS_COLOR = 0x7a6420;

export const ROOM_COLORS: Record<RoomType, number> = {
  monsters: 0x7a2e2e,
  elite: 0xa33a32,
  boss: 0xc9a227,
  loot: 0x8a7f5c,
  heal: 0x4d7a4a,
  companion: 0x4f6fa8,
  temptation: 0x6e3f8f,
};

export function text(scene: Phaser.Scene, x: number, y: number, value: string, opts: { size?: number; color?: string; origin?: number; originY?: number; wrap?: number } = {}): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, value, {
      fontFamily: FONT,
      fontSize: `${opts.size ?? 10}px`,
      color: opts.color ?? COLORS.text,
      wordWrap: opts.wrap ? { width: opts.wrap } : undefined,
    })
    .setOrigin(opts.origin ?? 0, opts.originY ?? opts.origin ?? 0);
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color = COLORS.panel): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, color).setOrigin(0).setStrokeStyle(1, COLORS.border);
}

/** Bouton rectangulaire cliquable. */
export class Button extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private enabled = true;
  private selected = false;

  constructor(scene: Phaser.Scene, x: number, y: number, w: number, h: number, value: string, onClick: () => void, size = 10) {
    super(scene, x, y);
    this.bg = scene.add.rectangle(0, 0, w, h, COLORS.panelLight).setOrigin(0).setStrokeStyle(1, COLORS.border);
    this.label = scene.add.text(w / 2, h / 2, value, { fontFamily: FONT, fontSize: `${size}px`, color: COLORS.text, align: "center", wordWrap: { width: w - 4 } }).setOrigin(0.5);
    this.add([this.bg, this.label]);
    this.setSize(w, h);
    this.bg.setInteractive({ useHandCursor: true });
    this.bg.on("pointerover", () => { if (this.enabled) this.bg.setFillStyle(0x2f2833); });
    this.bg.on("pointerout", () => this.refresh());
    // Pendant un fondu de sortie, les clics sont ignorés : l'action a déjà été faite.
    this.bg.on("pointerdown", () => {
      if (!this.enabled || scene.cameras.main.fadeEffect.isRunning) return;
      playSfx(scene, "click");
      onClick();
    });
    scene.add.existing(this);
  }

  setLabel(value: string): this { this.label.setText(value); return this; }
  /** Libellé sur une seule ligne, raccourci avec « … » s'il dépasse. */
  oneLine(): this { this.label.setWordWrapWidth(null); fitOneLine(this.label, this.label.text, this.width - 6); return this; }
  setEnabled(v: boolean): this { this.enabled = v; this.refresh(); return this; }
  setSelected(v: boolean): this { this.selected = v; this.refresh(); return this; }
  onHover(over: () => void, out: () => void): this {
    this.bg.on("pointerover", over);
    this.bg.on("pointerout", out);
    return this;
  }

  private refresh(): void {
    this.bg.setFillStyle(this.selected ? 0x3a2f22 : COLORS.panelLight);
    this.bg.setStrokeStyle(1, this.selected ? COLORS.highlight : COLORS.border);
    this.label.setColor(this.enabled ? COLORS.text : "#5a524b");
  }
}

/** Barre horizontale (PV, mana). */
export function bar(scene: Phaser.Scene, x: number, y: number, w: number, h: number, ratio: number, color: number): Phaser.GameObjects.Rectangle[] {
  const back = scene.add.rectangle(x, y, w, h, COLORS.barBack).setOrigin(0);
  const fill = scene.add.rectangle(x, y, Math.max(0, Math.min(1, ratio)) * w, h, color).setOrigin(0);
  return [back, fill];
}

/**
 * Garde le texte sur une seule ligne : s'il dépasse, le nom est raccourci avec « … ».
 * Un numéro final (« Goule rongée 2 ») est toujours conservé pour distinguer les doublons.
 */
export function fitOneLine(label: Phaser.GameObjects.Text, value: string, maxWidth: number): void {
  if (label.width <= maxWidth) return;
  const match = /^(.*?)( ×?\d+)$/.exec(value); // garde le numéro ou la quantité en fin de nom
  const base = match ? match[1] : value;
  const suffix = match ? match[2] : "";
  let cut = base.length;
  while (cut > 1 && label.setText(`${base.slice(0, cut).trimEnd()}…${suffix}`).width > maxWidth) cut--;
}

// ─── Transitions ─────────────────────────────────────────────────
const FADE_MS = 180;

/**
 * Change de scène avec un fondu au noir : la scène actuelle s'assombrit, la suivante s'éclaircit.
 * Un second clic pendant le fondu est ignoré.
 */
export function goTo(scene: Phaser.Scene, key: string, data?: object): void {
  const cam = scene.cameras.main;
  if (cam.fadeEffect.isRunning) return;
  cam.fadeOut(FADE_MS, 0, 0, 0);
  cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
    scene.scene.get(key).events.once(Phaser.Scenes.Events.CREATE, (next: Phaser.Scene) => next.cameras.main.fadeIn(FADE_MS, 0, 0, 0));
    scene.scene.start(key, data);
  });
}
