import { describe, expect, it } from "vitest";
import strings from "../data/strings.fr.json";
import { getDb } from "./db";
import { capitalize, hasText, t, variantCount } from "./i18n";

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
      ...["rewards", "companion", "combat"].flatMap((k) => [`roomScene.title.${k}`, `roomScene.desc.${k}`]),
      ...db.sins.flatMap((sin) => [`sin.${sin.id}.definite`, `sin.${sin.id}.defeated`]),
      ...[...db.heroes.keys()].flatMap((id) => [`heroClass.${id}.definite`, `hero.${id}.recruit`]),
      // chaque péché qui a son boss a ses donjons nommés
      ...db.sins.filter((sin) => sin.bossId).flatMap((sin) => [1, 2, 3].flatMap((i) => [`dungeon.${sin.id}.${i}.name`, `dungeon.${sin.id}.${i}.intro`])),
      ...db.sins.filter((sin) => sin.bossId).flatMap((sin) => ["intro", "death"].map((k) => `monster.${sin.bossId}.${k}`)),
      ...[1, 2, 3, 4, 5, 6].map((n) => `number.${n}`),
      ...["enemy", "ally", "self"].map((s) => `combat.side.${s}`),
      "combat.victory", "combat.defeat",
    ];
    expect(keys.filter((k) => !(k in table))).toEqual([]);
  });

  it("variantes et textes facultatifs", () => {
    expect(variantCount("prologue")).toBe(4);
    expect(variantCount("roomScene.heal", ".title")).toBe(3);
    expect(variantCount("roomScene.loot", ".title")).toBe(4);
    expect(variantCount("hall.ambience")).toBe(4);
    expect(variantCount("combat.intro")).toBe(3);
    expect(variantCount("cle.inconnue")).toBe(0);
    // chaque variante de salle a un titre et une description
    for (const kind of ["heal", "loot"]) {
      for (let i = 1; i <= variantCount(`roomScene.${kind}`, ".title"); i++) expect(hasText(`roomScene.${kind}.${i}.desc`)).toBe(true);
    }
    expect(hasText("monster.boss_avarice.steal")).toBe(true);
    expect(capitalize("l'Avarice")).toBe("L'Avarice");
  });
});
