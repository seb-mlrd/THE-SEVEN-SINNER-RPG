// Feuilles de sprites décrites par assets/sprites/manifest.json : chargement et création des animations Phaser.
import Phaser from "phaser";
import manifestJson from "../../assets/sprites/manifest.json";

export type AnimState = "idle" | "attack" | "hit" | "death" | "theft"; // theft : vol d'objet (Thésaurier)

export interface SpriteAnimDef {
  file: string;          // chemin relatif à assets/sprites/
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps: number;
  loop: boolean;
  impactFrame?: number;  // attack : frame (à partir de 0) où le coup porte ; défaut : milieu de l'animation
  reverse?: boolean;     // joue les frames de la dernière à la première
  footX?: number;        // colonne de pixels du centre du personnage dans une frame ; défaut : milieu de la frame
  footY?: number;        // ligne de pixels des pieds dans une frame (ancrage au sol) ; défaut : bas de la frame
  facing?: "left" | "right"; // sens dans lequel la feuille est dessinée ; défaut : droite
}

/** Clé du manifeste (id du héros ou du monstre) → animations disponibles. */
export type SpriteManifest = Record<string, Partial<Record<AnimState, SpriteAnimDef>>>;

const manifest = manifestJson as SpriteManifest;
const urls = import.meta.glob<string>("../../assets/sprites/**/*.png", { query: "?url", import: "default", eager: true });

export function textureKey(spriteId: string, state: AnimState): string {
  return `${spriteId}.${state}`;
}

export function spriteDefs(spriteId: string): Partial<Record<AnimState, SpriteAnimDef>> | null {
  return manifest[spriteId] ?? null;
}

/** À appeler dans preload() de la première scène. */
export function preloadSprites(scene: Phaser.Scene): void {
  for (const [id, anims] of Object.entries(manifest)) {
    for (const [state, def] of Object.entries(anims) as [AnimState, SpriteAnimDef][]) {
      const url = urls[`../../assets/sprites/${def.file}`];
      if (!url) { console.warn(`[sprites] fichier introuvable : ${def.file}`); continue; }
      scene.load.spritesheet(textureKey(id, state), url, { frameWidth: def.frameWidth, frameHeight: def.frameHeight });
    }
  }
}

/** À appeler dans create() après le chargement : crée les animations globales et vérifie les tailles. */
export function createSpriteAnimations(scene: Phaser.Scene): void {
  for (const [id, anims] of Object.entries(manifest)) {
    for (const [state, def] of Object.entries(anims) as [AnimState, SpriteAnimDef][]) {
      const key = textureKey(id, state);
      if (!scene.textures.exists(key) || scene.anims.exists(key)) continue;
      const source = scene.textures.get(key).getSourceImage();
      if (source.width !== def.frameWidth * def.frames || source.height !== def.frameHeight) {
        console.warn(`[sprites] ${key} : l'image fait ${source.width}×${source.height}, le manifeste annonce ${def.frames} × ${def.frameWidth}×${def.frameHeight}`);
      }
      const frames = scene.anims.generateFrameNumbers(key, { start: 0, end: def.frames - 1 });
      if (def.reverse) frames.reverse();
      scene.anims.create({ key, frames, frameRate: def.fps, repeat: def.loop ? -1 : 0 });
    }
  }
}
