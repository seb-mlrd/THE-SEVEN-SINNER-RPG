// Formule de dégâts (DESIGN.md § 7).

/** dégâts = round(brut × 100 / (100 + réduction)), minimum 1. Une réduction négative compte pour 0. */
export function computeDamage(raw: number, reduction: number): number {
  const r = Math.max(0, reduction);
  return Math.max(1, Math.round((raw * 100) / (100 + r)));
}
