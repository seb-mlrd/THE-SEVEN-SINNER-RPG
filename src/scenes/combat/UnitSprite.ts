// État d'animation d'une unité : idle en boucle, attack, hit et theft reviennent à idle, death est définitif.
import Phaser from "phaser";
import { spriteDefs, textureKey, type AnimState, type SpriteAnimDef } from "../sprites";

export class UnitSprite {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly id: string;
  private readonly defs: Partial<Record<AnimState, SpriteAnimDef>>;
  private readonly faceLeft: boolean;
  private state: AnimState = "idle";

  /** null si aucune animation idle n'est chargée pour cette unité (on garde alors le placeholder). */
  static create(scene: Phaser.Scene, spriteId: string, faceLeft: boolean): UnitSprite | null {
    const defs = spriteDefs(spriteId);
    if (!defs?.idle || !scene.anims.exists(textureKey(spriteId, "idle"))) return null;
    return new UnitSprite(scene, spriteId, defs, faceLeft);
  }

  private constructor(scene: Phaser.Scene, id: string, defs: Partial<Record<AnimState, SpriteAnimDef>>, faceLeft: boolean) {
    this.id = id;
    this.defs = defs;
    this.faceLeft = faceLeft;
    this.sprite = scene.add.sprite(0, 0, textureKey(id, "idle"));
    this.sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      if (this.state !== "idle" && this.state !== "death") this.play("idle");
    });
    this.play("idle");
  }

  get current(): AnimState {
    return this.state;
  }

  /** Lance une animation. La mort est définitive ; une animation absente du manifeste est ignorée. */
  play(state: AnimState): void {
    if (this.state === "death") return;
    const def = this.defs[state];
    if (!def) return;
    this.state = state;
    // On retourne la feuille si son sens de dessin (droite par défaut) n'est pas celui voulu.
    this.sprite.setFlipX(this.faceLeft !== (def.facing === "left"));
    // Ancrage sur les pieds ; quand le sprite est retourné, l'ancrage horizontal l'est aussi.
    const ox = (def.footX ?? def.frameWidth / 2) / def.frameWidth;
    this.sprite.setOrigin(this.sprite.flipX ? 1 - ox : ox, (def.footY ?? def.frameHeight) / def.frameHeight);
    this.sprite.play(textureKey(this.id, state));
  }

  /** Moment où le coup porte dans l'animation d'attaque, en millisecondes (0 si absente). */
  attackImpactMs(): number {
    const d = this.defs.attack;
    return d ? ((d.impactFrame ?? Math.floor(d.frames / 2)) / d.fps) * 1000 : 0;
  }

  /** Durée de l'animation de mort en millisecondes (0 si absente). */
  deathDuration(): number {
    const d = this.defs.death;
    return d ? (d.frames / d.fps) * 1000 : 0;
  }
}
