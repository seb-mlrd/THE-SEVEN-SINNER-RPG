// Noms des héros : le héros de départ de chaque classe, puis des recrues tirées dans les réserves de heroes.json.
import type { Db } from "./db";
import type { GameState } from "./GameState";
import { Rng, deriveSeed } from "./rng";

export interface HeroName {
  firstName: string;
  lastName: string;  // « de Valcendre » ou « Maudrac » : le nom complet est toujours « prénom nom »
}

export function fullName(h: HeroName): string {
  return `${h.firstName} ${h.lastName}`;
}

/**
 * Nom d'un nouveau héros de la classe `heroId`. Le héros de départ de la classe (Aldric de Valcendre...)
 * s'il n'est pas déjà dans la partie ; sinon un prénom de la classe et un nom de famille commun ou noble,
 * tirés avec la seed de la partie et l'uid du héros. Évite les prénoms et noms déjà portés tant que c'est possible.
 */
export function nameForNewHero(db: Db, state: GameState, heroId: string, uid: string): HeroName {
  const data = db.hero(heroId);
  const named = state.heroes.filter((h) => h.firstName);
  const usedFull = new Set(named.map(fullName));
  const starter = { firstName: data.firstName, lastName: data.lastName };
  if (!usedFull.has(fullName(starter))) return starter;

  const rng = new Rng(deriveSeed(state.seed, "name", uid));
  const usedFirst = new Set(named.map((h) => h.firstName));
  const usedLast = new Set(named.map((h) => h.lastName));
  const { surnames, nobleChance } = db.heroNames;
  const lastPool = rng.chance(nobleChance) ? surnames.noble : surnames.common;
  const fresh = <T>(all: readonly T[], used: Set<T>) => {
    const left = all.filter((x) => !used.has(x));
    return left.length > 0 ? left : all;
  };
  const firsts = fresh(data.firstNames, usedFirst);
  const lasts = fresh(lastPool, usedLast);
  for (let attempt = 0; attempt < 32; attempt++) {
    const name = { firstName: rng.pick(firsts), lastName: rng.pick(lasts) };
    if (!usedFull.has(fullName(name))) return name;
  }
  return { firstName: rng.pick(firsts), lastName: rng.pick(lasts) };
}

/** Sauvegardes d'avant les noms : donne un nom à chaque héros qui n'en a pas (dans l'ordre d'arrivée). */
export function ensureHeroNames(db: Db, state: GameState): void {
  for (const h of state.heroes) {
    if (h.firstName && h.lastName) continue;
    const name = nameForNewHero(db, state, h.heroId, h.uid);
    h.firstName = name.firstName;
    h.lastName = name.lastName;
  }
}
