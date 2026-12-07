// Effets sonores. Un effet listé dans assets/audio/manifest.json (« sfx ») joue son fichier ;
// sinon un son de remplacement est synthétisé avec Web Audio (aucun fichier, aucun asset externe).
import Phaser from "phaser";
import { volumeFactor } from "./audioSettings";
import manifestJson from "../../assets/audio/manifest.json";

export type SfxId = "hit_physical" | "hit_magic" | "hit_status" | "heal" | "death" | "steal" | "summon" | "buff" | "click";

const manifest = manifestJson as { sfx?: Partial<Record<SfxId, string>> };
const urls = import.meta.glob<string>("../../assets/audio/sfx/**/*.{mp3,ogg,wav}", { query: "?url", import: "default", eager: true });

const SFX_VOLUME = 0.35;
/** Un même effet ne se superpose pas à lui-même plus vite que ça (une zone qui touche 4 cibles). */
const MIN_GAP_MS = 60;
const lastPlayed = new Map<SfxId, number>();

function key(id: SfxId): string {
  return `sfx.${id}`;
}

export function preloadSfx(scene: Phaser.Scene): void {
  for (const [id, file] of Object.entries(manifest.sfx ?? {})) {
    const url = urls[`../../assets/audio/${file}`];
    if (!url) { console.warn(`[sfx] fichier introuvable : ${file}`); continue; }
    scene.load.audio(key(id as SfxId), url);
  }
}

export function playSfx(scene: Phaser.Scene, id: SfxId): void {
  if (volumeFactor("sfx") === 0) return;
  const now = scene.time.now;
  if (now - (lastPlayed.get(id) ?? -Infinity) < MIN_GAP_MS) return;
  lastPlayed.set(id, now);
  if (scene.cache.audio.exists(key(id))) {
    scene.sound.play(key(id), { volume: SFX_VOLUME * volumeFactor("sfx") });
    return;
  }
  const ctx = (scene.sound as Partial<Phaser.Sound.WebAudioSoundManager>).context;
  if (ctx && ctx.state === "running") synth(ctx, id);
}

// ─── Sons de remplacement ───────────────────────────────────────
interface Tone {
  type: OscillatorType;
  from: number;      // fréquence de départ (Hz)
  to: number;        // fréquence d'arrivée
  start: number;     // décalage (s)
  length: number;    // durée (s)
  gain: number;
}

const TONES: Record<SfxId, Tone[]> = {
  hit_physical: [{ type: "square", from: 140, to: 50, start: 0, length: 0.09, gain: 0.5 }],
  hit_magic: [{ type: "sine", from: 720, to: 180, start: 0, length: 0.2, gain: 0.45 }, { type: "triangle", from: 360, to: 120, start: 0.02, length: 0.18, gain: 0.25 }],
  hit_status: [{ type: "triangle", from: 220, to: 160, start: 0, length: 0.08, gain: 0.3 }],
  heal: [{ type: "sine", from: 523, to: 523, start: 0, length: 0.12, gain: 0.35 }, { type: "sine", from: 659, to: 659, start: 0.1, length: 0.16, gain: 0.35 }],
  death: [{ type: "sawtooth", from: 180, to: 40, start: 0, length: 0.45, gain: 0.3 }],
  steal: [{ type: "triangle", from: 1200, to: 1200, start: 0, length: 0.06, gain: 0.3 }, { type: "triangle", from: 1600, to: 1600, start: 0.07, length: 0.08, gain: 0.3 }],
  summon: [{ type: "sawtooth", from: 60, to: 90, start: 0, length: 0.5, gain: 0.3 }, { type: "square", from: 45, to: 45, start: 0.1, length: 0.35, gain: 0.15 }],
  buff: [{ type: "sine", from: 392, to: 587, start: 0, length: 0.22, gain: 0.3 }],
  click: [{ type: "square", from: 330, to: 330, start: 0, length: 0.025, gain: 0.12 }],
};

function synth(ctx: AudioContext, id: SfxId): void {
  const t0 = ctx.currentTime;
  for (const tone of TONES[id]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.from, t0 + tone.start);
    osc.frequency.exponentialRampToValueAtTime(tone.to, t0 + tone.start + tone.length);
    gain.gain.setValueAtTime(tone.gain * SFX_VOLUME * volumeFactor("sfx"), t0 + tone.start);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + tone.start + tone.length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0 + tone.start);
    osc.stop(t0 + tone.start + tone.length + 0.02);
  }
}
