import { describe, expect, it } from "vitest";
import { getDb } from "./db";
import { manorOpen, worldRoute } from "./worldMap";

const db = getDb();
const per = db.rules.dungeonsPerSin;

describe("carte du gouffre", () => {
  it("couvre tous les donjons de tous les péchés, dans l'ordre, le boss en dernier", () => {
    const world = worldRoute(db, 1);
    expect(world.map((w) => w.sin.id)).toEqual(db.sins.map((s) => s.id));
    expect(world.flatMap((w) => w.steps.map((s) => s.dungeon))).toEqual(Array.from({ length: db.sins.length * per }, (_, i) => i + 1));
    expect(world[0].steps.at(-1)?.bossId).toBe("boss_avarice");
    expect(world[0].steps.slice(0, -1).every((s) => s.bossId === null)).toBe(true);
  });

  it("marque les donjons finis, le prochain et les péchés atteints", () => {
    const world = worldRoute(db, per + 2); // deuxième donjon du deuxième péché
    expect(world[0].steps.every((s) => s.status === "cleared")).toBe(true);
    expect(world[1].steps.map((s) => s.status)).toEqual(["cleared", "next", ...Array(per - 2).fill("later")]);
    expect(world.map((w) => w.reached)).toEqual(db.sins.map((_, i) => i <= 1));
    expect(manorOpen(db, per + 2)).toBe(false);
    expect(manorOpen(db, db.sins.length * per + 1)).toBe(true);
  });
});
