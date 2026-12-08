// Affichage d'une unité : sprite (ou rectangle placeholder), nom, PV, mana, statuts, intention.
import Phaser from "phaser";
import type { Character } from "../../core/Character";
import type { HeroData, MonsterData } from "../../core/types";
import { t } from "../../core/i18n";
import { session } from "../session";
import type { AnimState } from "../sprites";
import { BOSS_COLOR, COLORS, FONT, MONSTER_COLOR, ROLE_COLORS, fitOneLine } from "../ui";
import { UnitSprite } from "./UnitSprite";

export type Highlight = "none" | "active" | "target" | "affected";

/** Ligne du sol : les pieds de toutes les unités s'y posent. */
export const FEET_Y = 238;
/** Agrandissement des feuilles de sprites. Un facteur non entier rend certains pixels plus larges que d'autres. */
export const SPRITE_SCALE = 1.5;
/** Les boss sont dessinés à la même échelle que les autres : on les agrandit davantage pour qu'ils dominent la scène. */
export const BOSS_SPRITE_SCALE = 2.5;
export const UNIT_SPACING = 70;
const CENTER_X = 320;
/** Écart entre le centre de l'écran et la position 1 de chaque camp. */
const FRONT_GAP = 48;
const NAME_MAX_WIDTH = UNIT_SPACING - 2;
/** Hauteur du nom au-dessus de la zone de l'unité (les têtes des sprites dépassent de cette zone). */
const NAME_OFFSET = 18;

/** Recul du boss par rapport à l'équipe, et place qu'il occupe devant les unités qui se tiennent derrière lui. */
const BOSS_GAP = 40;
const BEHIND_BOSS_GAP = 88;
const BEHIND_BOSS_SPACING = 56;

/** Vrai quand la ligne ennemie est menée par un boss (toujours en position 1 : il est immobile). */
let bossLine = false;
export function setBossLine(value: boolean): void {
  bossLine = value;
}

export function unitX(side: Character["side"], index: number): number {
  // Symétrie : héros à gauche, ennemis à droite, la position 1 de chaque camp au plus près du centre.
  if (side === "hero") return CENTER_X - FRONT_GAP - index * UNIT_SPACING;
  if (!bossLine) return CENTER_X + FRONT_GAP + index * UNIT_SPACING;
  // Le boss, plus grand, se tient en retrait ; ses renforts se serrent derrière lui pour rester dans l'écran.
  const bossX = CENTER_X + FRONT_GAP + BOSS_GAP;
  return index === 0 ? bossX : bossX + BEHIND_BOSS_GAP + (index - 1) * BEHIND_BOSS_SPACING;
}

export class UnitView extends Phaser.GameObjects.Container {
  readonly unit: Character;
  private readonly shape: Phaser.GameObjects.Rectangle;
  private readonly frame: Phaser.GameObjects.Rectangle;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly manaFill: Phaser.GameObjects.Rectangle;
  private readonly nameText: Phaser.GameObjects.Text;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly statusText: Phaser.GameObjects.Text;
  /** Intention annoncée (ennemis), au-dessus du nom. */
  private readonly intentText: Phaser.GameObjects.Text;
  private readonly boxW: number;
  private readonly boxH: number;
  /** Sprite animé si le manifeste en fournit un pour cette unité ; sinon on garde le rectangle placeholder. */
  private readonly anim: UnitSprite | null;
  private readonly shadow: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene, unit: Character, displayName: string, index: number, onClick: (v: UnitView) => void, onHover: (v: UnitView | null) => void) {
    const boss = unit.side === "enemy" && (unit.data as MonsterData).tier === "boss";
    const boxH = boss ? 150 : 84;
    super(scene, unitX(unit.side, index), FEET_Y - boxH / 2);
    this.unit = unit;
    this.boxW = boss ? 80 : 54;
    this.boxH = boxH;
    const color = unit.side === "hero" ? ROLE_COLORS[(unit.data as HeroData).role] : boss ? BOSS_COLOR : MONSTER_COLOR;

    this.frame = scene.add.rectangle(0, 0, this.boxW + 6, this.boxH + 6).setStrokeStyle(1, COLORS.highlight).setVisible(false);
    this.shape = scene.add.rectangle(0, 0, this.boxW, this.boxH, color).setStrokeStyle(1, 0x000000);
    this.shadow = scene.add.ellipse(0, this.boxH / 2 - 1, this.boxW + 16, 10, 0x000000, 0.4);
    const name = scene.add.text(0, -this.boxH / 2 - NAME_OFFSET, displayName, { fontFamily: FONT, fontSize: "8px", color: COLORS.text, stroke: "#000000", strokeThickness: 2 }).setOrigin(0.5, 0.5);
    fitOneLine(name, displayName, NAME_MAX_WIDTH);
    this.nameText = name;
    const top = this.boxH / 2 + 4;
    const hpBack = scene.add.rectangle(-this.boxW / 2, top, this.boxW, 4, COLORS.barBack).setOrigin(0);
    this.hpFill = scene.add.rectangle(-this.boxW / 2, top, this.boxW, 4, COLORS.hpBar).setOrigin(0);
    const manaBack = scene.add.rectangle(-this.boxW / 2, top + 6, this.boxW, 3, COLORS.barBack).setOrigin(0);
    this.manaFill = scene.add.rectangle(-this.boxW / 2, top + 6, this.boxW, 3, COLORS.manaBar).setOrigin(0);
    this.hpText = scene.add.text(0, top + 12, "", { fontFamily: FONT, fontSize: "8px", color: COLORS.text, stroke: "#000000", strokeThickness: 2 }).setOrigin(0.5, 0);
    this.statusText = scene.add.text(0, top + 22, "", { fontFamily: FONT, fontSize: "8px", color: COLORS.gold, align: "center", wordWrap: { width: 60 }, stroke: "#000000", strokeThickness: 2 }).setOrigin(0.5, 0);
    this.intentText = scene.add.text(0, -this.boxH / 2 - NAME_OFFSET - 6, "", { fontFamily: FONT, fontSize: "8px", color: COLORS.text, align: "center", stroke: "#000000", strokeThickness: 2 }).setOrigin(0.5, 1);
    this.add([this.shadow, this.frame, this.shape, name, hpBack, this.hpFill, manaBack, this.manaFill, this.hpText, this.statusText, this.intentText]);

    this.anim = UnitSprite.create(scene, unit.data.id, unit.side === "enemy");
    if (this.anim) {
      // Le rectangle reste comme zone cliquable invisible ; les pieds du sprite se posent sur son bord bas.
      this.shape.setFillStyle(color, 0).setStrokeStyle();
      this.anim.sprite.setPosition(0, this.boxH / 2).setScale(boss ? BOSS_SPRITE_SCALE : SPRITE_SCALE);
      this.addAt(this.anim.sprite, 2);
    }

    this.shape.setInteractive({ useHandCursor: true });
    this.shape.on("pointerdown", () => onClick(this));
    this.shape.on("pointerover", () => onHover(this));
    this.shape.on("pointerout", () => onHover(null));
    scene.add.existing(this);
  }

  refresh(): void {
    const u = this.unit;
    const maxHp = u.getStat("maxHp"), maxMana = u.getStat("maxMana");
    this.hpFill.width = this.boxW * Math.max(0, u.combat.hp) / Math.max(1, maxHp);
    this.manaFill.width = maxMana > 0 ? (this.boxW * u.combat.mana) / maxMana : 0;
    this.hpText.setText(`${Math.max(0, u.combat.hp)}/${maxHp}`);
    this.statusText.setText(
      u.combat.statuses
        .map((s) => `${t(`status.short.${s.dataId}`)}${s.stacks > 1 ? `×${s.stacks}` : ""}${session.db.status(s.dataId).permanent ? "" : `:${s.turnsLeft}`}`)
        .join(" "),
    );
  }

  /** Affiche l'intention (deux lignes au plus : action, cible) ; null l'efface. */
  setIntent(lines: [string, string] | null, color: string = COLORS.text): void {
    if (!lines) { this.intentText.setText(""); return; }
    // Chaque ligne tient dans la largeur d'une position, comme le nom.
    const fitted = lines.map((l) => {
      this.intentText.setText(l);
      fitOneLine(this.intentText, l, NAME_MAX_WIDTH);
      return this.intentText.text;
    });
    this.intentText.setText(fitted.filter((l) => l !== "").join("\n")).setColor(color);
  }

  setHighlight(h: Highlight): void {
    // L'unité dont c'est le tour a son nom en or ; le cadre ne sert qu'aux cibles.
    this.nameText.setColor(h === "active" ? COLORS.gold : COLORS.text);
    this.frame.setVisible(h === "target" || h === "affected");
    this.frame.setStrokeStyle(1, h === "target" ? COLORS.target : 0xa33a32);
  }

  moveToIndex(index: number, delay = 0): void {
    this.scene.tweens.add({ targets: this, x: unitX(this.unit.side, index), duration: 250, delay, ease: "Quad.easeOut" });
  }

  shake(): void {
    const x = this.x;
    this.scene.tweens.add({ targets: this, x: x + 3, duration: 40, yoyo: true, repeat: 2, onComplete: () => { this.x = x; } });
  }

  floatText(value: string, color: string): void {
    const label = this.scene.add.text(this.x, this.y - this.boxH / 2, value, { fontFamily: FONT, fontSize: "12px", color, stroke: "#000000", strokeThickness: 2 }).setOrigin(0.5);
    this.scene.tweens.add({ targets: label, y: label.y - 22, alpha: 0, duration: 900, ease: "Quad.easeOut", onComplete: () => label.destroy() });
  }

  playAnim(state: AnimState): void {
    this.anim?.play(state);
  }

  /** Délai avant l'impact de l'attaque de cette unité (0 sans sprite). */
  attackImpactMs(): number {
    return this.anim?.attackImpactMs() ?? 0;
  }

  /** Joue la mort puis efface l'unité ; renvoie la durée de l'animation de mort (0 sans sprite). */
  fadeOut(): number {
    this.shape.disableInteractive();
    let delay = 200;
    let deathMs = 0;
    if (this.anim) {
      // On cache barres et textes, on laisse l'animation de mort se jouer, puis le corps s'efface.
      for (const child of this.list) if (child !== this.anim.sprite && child !== this.shadow) (child as Phaser.GameObjects.Components.Visible & Phaser.GameObjects.GameObject).setVisible(false);
      this.anim.play("death");
      deathMs = this.anim.deathDuration();
      delay = deathMs + 400;
    }
    this.scene.tweens.add({ targets: this, alpha: 0, duration: 500, delay, onComplete: () => this.setVisible(false) });
    return deathMs;
  }
}
