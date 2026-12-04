import { describe, expect, it } from "vitest";
import strings from "../data/strings.fr.json";
import { getDb } from "./db";
import { t } from "./i18n";

const table: Record<string, string> = strings;
const sceneSources = import.meta.glob<string>("../scenes/**/*.ts", { query: "?raw", import: "default", eager: true });

describe("i18n", () => {
  it("remplace les paramètres", () => {
    expect(t("hall.gold", { gold: 12 })).toBe("Or : 12");
    expect(t("cle.inconnue")).toBe("cle.inconnue");
  });

  it("chaque clé littérale utilisée par les scènes existe", () => {
    const missing: string[] = [];
    for (const code of Object.values(sceneSources)) {
      for (const m of code.matchAll(/\bt\(\s*"([^"]+)"/g)) if (!(m[1] in table)) missing.push(m[1]);
    }
    expect(missing).toEqual([]);
  });

  it("les clés construites à partir des données existent", () => {
    const db = getDb();
    const keys = [
      ...[...db.statuses.keys()].map((id) => `status.short.${id}`),
      ...[...db.heroes.values()].map((h) => `role.${h.role}`),
      ...["maxHp", "maxMana", "ad", "ap", "defense", "magicRes", "speed"].map((s) => `stat.${s}`),
      ...["helmet", "chest", "arm1", "arm2", "legs", "weapon", "shield"].map((s) => `slot.${s}`),
      ...["helmet", "chest", "arm", "legs", "weapon", "shield"].map((s) => `itemSlot.${s}`),
      ...["monsters", "elite", "boss", "loot", "heal", "companion"].flatMap((r) => [`room.${r}`, `room.glyph.${r}`]),
      ...["rewards", "loot", "heal", "companion", "combat"].flatMap((k) => [`roomScene.title.${k}`, `roomScene.desc.${k}`]),
      ...["enemy", "ally", "self"].map((s) => `combat.side.${s}`),
      "combat.victory", "combat.defeat",
    ];
    expect(keys.filter((k) => !(k in table))).toEqual([]);
  });
});
