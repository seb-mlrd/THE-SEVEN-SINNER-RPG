// Textes de lore qui dépendent des données (noms de donjon, péchés avec article) : simple mise en forme, aucune règle.
import type { Db } from "../core/db";
import { dungeonIndexInSin } from "../core/flavor";
import { sinForDungeon } from "../core/dungeon/encounters";
import { hasText, t } from "../core/i18n";

/** Nom et phrase d'entrée du donjon (« Les Caves du Thésaurier »), s'ils sont écrits pour son péché. */
export function dungeonLore(db: Db, dungeon: number): { name: string; intro: string } | null {
  const sin = sinForDungeon(db, dungeon);
  if (!sin) return null;
  const key = `dungeon.${sin.id}.${dungeonIndexInSin(dungeon, db.rules.dungeonsPerSin)}`;
  return hasText(`${key}.name`) ? { name: t(`${key}.name`), intro: t(`${key}.intro`) } : null;
}

/** « Donjon 1 — Les Caves du Thésaurier », ou « Donjon 6 » sans nom écrit. */
export function dungeonTitle(db: Db, dungeon: number): string {
  const lore = dungeonLore(db, dungeon);
  return lore ? t("map.title", { dungeon, name: lore.name }) : t("map.titlePlain", { dungeon });
}

/** Le péché avec son article (« l'Avarice ») ; à défaut, son nom. */
export function sinDefinite(sinId: string, fallback: string): string {
  const key = `sin.${sinId}.definite`;
  return hasText(key) ? t(key) : fallback;
}
