// Musique décrite par assets/audio/manifest.json : pistes en boucle, jingles joués une fois, musique propre à chaque boss.
// Le gestionnaire de son de Phaser est global : la musique continue d'une scène à l'autre.
import Phaser from "phaser";
import manifestJson from "../../assets/audio/manifest.json";
import { volumeFactor } from "./audioSettings";

interface AudioManifest {
  tracks: Record<string, string>;   // id → fichier relatif à assets/audio/
  jingles: Record<string, string>;
  bosses: Record<string, string>;   // id du monstre boss → id de piste
}

const manifest = manifestJson as AudioManifest;
const urls = import.meta.glob<string>("../../assets/audio/**/*.mp3", { query: "?url", import: "default", eager: true });

const MUSIC_VOLUME = 0.5;
const JINGLE_VOLUME = 0.6;
const FADE_MS = 600;

let current: { id: string; sound: Phaser.Sound.BaseSound } | null = null;
let jingle: Phaser.Sound.BaseSound | null = null;
/** Piste demandée pendant un jingle : elle démarre quand le jingle se termine. */
let queued: string | null = null;

function key(id: string): string {
  return `music.${id}`;
}

export function preloadMusic(scene: Phaser.Scene): void {
  for (const [id, file] of [...Object.entries(manifest.tracks), ...Object.entries(manifest.jingles)]) {
    const url = urls[`../../assets/audio/${file}`];
    if (!url) { console.warn(`[music] fichier introuvable : ${file}`); continue; }
    scene.load.audio(key(id), url);
  }
}

/** Piste du combat : celle du premier boss présent qui en a une, sinon la musique de combat. */
export function combatTrack(enemyIds: readonly string[]): string {
  for (const id of enemyIds) {
    const track = manifest.bosses[id];
    if (track) return track;
  }
  return "combat";
}

function stopCurrent(scene: Phaser.Scene): void {
  if (!current) return;
  const sound = current.sound;
  current = null;
  scene.tweens.add({ targets: sound, volume: 0, duration: FADE_MS, onComplete: () => sound.destroy() });
}

/** Joue une piste en boucle. Ne fait rien si elle joue déjà ; attend la fin d'un jingle en cours. */
export function playMusic(scene: Phaser.Scene, id: string): void {
  if (jingle) { queued = id; return; }
  if (current?.id === id) return;
  stopCurrent(scene);
  if (!scene.cache.audio.exists(key(id))) return;
  const sound = scene.sound.add(key(id), { loop: true, volume: MUSIC_VOLUME * volumeFactor("music") });
  sound.play();
  current = { id, sound };
}

/** Coupe la musique et joue un jingle une fois ; la piste demandée entre-temps prend le relais. */
export function playJingle(scene: Phaser.Scene, id: string): void {
  stopCurrent(scene);
  jingle?.destroy();
  jingle = null;
  if (!scene.cache.audio.exists(key(id))) return;
  const sound = scene.sound.add(key(id), { volume: JINGLE_VOLUME * volumeFactor("music") });
  jingle = sound;
  sound.once(Phaser.Sound.Events.COMPLETE, () => {
    sound.destroy();
    if (jingle !== sound) return;
    jingle = null;
    const next = queued;
    queued = null;
    if (next) playMusic(scene.game.scene.getScenes(true)[0] ?? scene, next);
  });
  sound.play();
}

/** Applique tout de suite le réglage de volume de la musique à la piste et au jingle en cours. */
export function applyMusicVolume(): void {
  const f = volumeFactor("music");
  // Les sons Web Audio, HTML5 et muets exposent tous un volume modifiable.
  if (current) (current.sound as unknown as { volume: number }).volume = MUSIC_VOLUME * f;
  if (jingle) (jingle as unknown as { volume: number }).volume = JINGLE_VOLUME * f;
}
