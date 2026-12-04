// Fonds de combat décrits par assets/backgrounds/manifest.json : péché → type de salle → image.
import Phaser from "phaser";
import manifestJson from "../../assets/backgrounds/manifest.json";
import type { RoomType } from "../core/types";

export interface BackgroundDef {
  file: string;    // chemin relatif à assets/backgrounds/
  floorY: number;  // ligne de pixels (dans l'image d'origine) où commence le sol
}

type BackgroundManifest = Record<string, Partial<Record<RoomType, BackgroundDef>>>;

const manifest = manifestJson as BackgroundManifest;
const urls = import.meta.glob<string>("../../assets/backgrounds/**/*.png", { query: "?url", import: "default", eager: true });

function key(sinId: string, room: string): string {
  return `bg.${sinId}.${room}`;
}

export function preloadBackgrounds(scene: Phaser.Scene): void {
  for (const [sinId, rooms] of Object.entries(manifest)) {
    for (const [room, def] of Object.entries(rooms) as [RoomType, BackgroundDef][]) {
      const url = urls[`../../assets/backgrounds/${def.file}`];
      if (!url) { console.warn(`[backgrounds] fichier introuvable : ${def.file}`); continue; }
      scene.load.image(key(sinId, room), url);
    }
  }
}

/**
 * Pose le fond d'une salle, agrandi en nombre entier pour couvrir la largeur de l'écran,
 * et décalé verticalement pour que le haut du sol arrive à `floorLineY`.
 * Renvoie false s'il n'y a pas de fond pour ce péché et ce type de salle.
 */
export function addBackground(scene: Phaser.Scene, sinId: string | undefined, room: RoomType, floorLineY: number): boolean {
  const def = sinId ? manifest[sinId]?.[room] : undefined;
  if (!sinId || !def || !scene.textures.exists(key(sinId, room))) return false;
  const image = scene.add.image(0, 0, key(sinId, room)).setOrigin(0);
  const scale = Math.max(1, Math.floor(scene.scale.width / image.width));
  image.setScale(scale);
  image.y = Math.min(0, floorLineY - def.floorY * scale);
  return true;
}
