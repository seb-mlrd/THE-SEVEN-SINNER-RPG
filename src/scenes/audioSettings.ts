// Réglages du son (musique, effets) : préférences de l'appareil, gardées hors de la sauvegarde de partie.
const STORAGE_KEY = "seven-sinners.audio";
export const VOLUME_STEPS = 10;

export interface AudioSettings {
  music: number;   // 0 à VOLUME_STEPS
  sfx: number;
}

let settings: AudioSettings | null = null;

function clampStep(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(VOLUME_STEPS, Math.round(v))) : fallback;
}

export function audioSettings(): AudioSettings {
  if (settings) return settings;
  let raw: Partial<AudioSettings> = {};
  try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<AudioSettings>; } catch { /* réglages illisibles : valeurs par défaut */ }
  settings = { music: clampStep(raw.music, VOLUME_STEPS), sfx: clampStep(raw.sfx, VOLUME_STEPS) };
  return settings;
}

export function setVolume(kind: keyof AudioSettings, step: number): void {
  const s = audioSettings();
  s[kind] = clampStep(step, s[kind]);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* stockage indisponible : le réglage vaut pour la session */ }
}

/** Facteur de volume (0 à 1) à appliquer aux volumes de base. */
export function volumeFactor(kind: keyof AudioSettings): number {
  return audioSettings()[kind] / VOLUME_STEPS;
}
