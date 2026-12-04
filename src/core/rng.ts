// Générateur pseudo-aléatoire déterministe (mulberry32).
// Aucun tirage natif du navigateur dans core/ : tout tirage passe par ici.

export class Rng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** Nombre dans [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Entier dans [min, max], bornes incluses. */
  int(min: number, max: number): number {
    if (max < min) throw new Error(`Rng.int: max (${max}) < min (${min})`);
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** true avec la probabilité p (0 à 1). */
  chance(p: number): boolean {
    return this.next() < p;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error("Rng.pick: liste vide");
    return items[Math.floor(this.next() * items.length)];
  }

  /** Tirage pondéré ; les poids nuls ou négatifs sont ignorés. */
  weighted<T>(entries: readonly { value: T; weight: number }[]): T {
    const valid = entries.filter((e) => e.weight > 0);
    const total = valid.reduce((sum, e) => sum + e.weight, 0);
    if (total <= 0) throw new Error("Rng.weighted: aucun poids positif");
    let roll = this.next() * total;
    for (const e of valid) {
      roll -= e.weight;
      if (roll < 0) return e.value;
    }
    return valid[valid.length - 1].value;
  }

  /** Renvoie une copie mélangée (Fisher-Yates). */
  shuffle<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

/** Combine plusieurs valeurs en une seed 32 bits (pour dériver une seed par donjon, par salle...). */
export function deriveSeed(...parts: (number | string)[]): number {
  let h = 0x811c9dc5;
  for (const part of parts) {
    const s = String(part);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= 0x7c; // séparateur
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
