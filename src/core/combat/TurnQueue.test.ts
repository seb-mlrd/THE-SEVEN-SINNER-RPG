import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { Rng } from "../rng";
import { TurnQueue, rollInitiative } from "./TurnQueue";

const db = getDb();
const units = () => [
  new Character(db, { uid: "gardien", side: "hero", data: db.hero("gardien") }),      // speed 3
  new Character(db, { uid: "lame", side: "hero", data: db.hero("lame") }),            // speed 6
  new Character(db, { uid: "mimique", side: "enemy", data: db.monster("mimique") }),   // speed 2
  new Character(db, { uid: "percepteur", side: "enemy", data: db.monster("percepteur_os") }), // speed 5
];

describe("TurnQueue", () => {
  it("trie par speed + 1d4 décroissant, 1d4 entre 1 et 4", () => {
    const init = rollInitiative(units(), new Rng(5));
    for (const i of init) expect(i.roll).toBeGreaterThanOrEqual(1);
    for (const i of init) expect(i.roll).toBeLessThanOrEqual(4);
    for (let k = 1; k < init.length; k++) expect(init[k - 1].value).toBeGreaterThanOrEqual(init[k].value);
  });

  it("même seed = même ordre", () => {
    const a = rollInitiative(units(), new Rng(99)).map((i) => i.uid);
    const b = rollInitiative(units(), new Rng(99)).map((i) => i.uid);
    expect(a).toEqual(b);
  });

  it("l'ordre suit la vitesse sur de nombreux rounds (la plus rapide finit souvent première)", () => {
    const rng = new Rng(1);
    let lameFirst = 0;
    for (let r = 0; r < 200; r++) if (rollInitiative(units(), rng)[0].uid === "lame") lameFirst++;
    expect(lameFirst).toBeGreaterThan(80);
  });

  it("next() saute les unités mortes et renvoie null en fin de round", () => {
    const q = new TurnQueue();
    const order = q.newRound(units(), new Rng(2));
    const dead = order[1];
    const seen: string[] = [];
    for (let uid = q.next((u) => u !== dead); uid; uid = q.next((u) => u !== dead)) seen.push(uid);
    expect(seen).toEqual(order.filter((u) => u !== dead));
    expect(q.next(() => true)).toBeNull();
  });
});
