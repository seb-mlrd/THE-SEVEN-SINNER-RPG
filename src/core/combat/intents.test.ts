import { describe, expect, it } from "vitest";
import { Character } from "../Character";
import { getDb } from "../db";
import { EventBus, type GameEvents, type IntentInfo } from "../events";
import { Rng } from "../rng";
import { CombatManager } from "./CombatManager";
import { skillIntentKind } from "./intents";
import { addStatus } from "./statuses";

const db = getDb();

function setup(heroIds: string[], monsterIds: string[], seed = 1) {
  const heroes = heroIds.map((id, i) => new Character(db, { uid: `h${i + 1}_${id}`, side: "hero", data: db.hero(id) }));
  const enemies = monsterIds.map((id, i) => new Character(db, { uid: `e${i + 1}_${id}`, side: "enemy", data: db.monster(id) }));
  const bus = new EventBus();
  const cm = new CombatManager({ db, rng: new Rng(seed), bus, heroes, enemies });
  const actions: GameEvents["action_used"][] = [];
  bus.on("action_used", (e) => actions.push(e));
  return { cm, bus, heroes, enemies, actions };
}

/** Les héros passent leur tour jusqu'à ce que l'unité donnée soit active (ou que le combat s'arrête). */
function passUntil(cm: CombatManager, uid: string): void {
  for (let i = 0; i < 50 && cm.phase === "AWAIT_ACTION" && cm.active?.uid !== uid; i++) {
    if (cm.active!.side === "hero") cm.act({ type: "pass" });
    else cm.playAiTurn();
  }
}

/** Première seed où une intention remplit la condition. */
function findSeed(heroIds: string[], monsterIds: string[], cond: (i: IntentInfo) => boolean) {
  for (let seed = 1; seed < 500; seed++) {
    const s = setup(heroIds, monsterIds, seed);
    s.cm.start();
    if (s.cm.intents().some(cond)) return s;
  }
  throw new Error("aucune seed ne convient");
}

describe("intentions ennemies", () => {
  it("chaque ennemi annonce une intention au début du round, avec un événement", () => {
    const { cm, bus } = setup(["gardien", "lame", "pretresse"], ["mimique", "gobelin_thesauriseur", "percepteur_os"]);
    const events: IntentInfo[][] = [];
    bus.on("intents_changed", (e) => events.push(e.intents));
    cm.start();
    expect(events.length).toBeGreaterThan(0);
    const firstRound = events[0];
    expect(firstRound.map((i) => i.unitId)).toEqual(["e1_mimique", "e2_gobelin_thesauriseur", "e3_percepteur_os"]);
    for (const i of firstRound) {
      expect(i.kind).toBe("attack");
      expect(i.targetIds.length).toBe(1);
      expect(i.damage!.min).toBeGreaterThan(0);
    }
  });

  it("l'intention annoncée est celle qui est jouée", () => {
    const { cm, enemies, actions } = setup(["gardien", "lame", "pretresse"], ["gobelin_thesauriseur", "percepteur_os"], 7);
    cm.start();
    const announced = cm.intents();
    for (const e of enemies) {
      const intent = announced.find((i) => i.unitId === e.uid)!;
      passUntil(cm, e.uid);
      if (cm.round !== 1) break; // tous les tours du round ont été joués
      cm.playAiTurn();
      const played = actions.at(-1)!;
      expect(played.unitId).toBe(e.uid);
      expect(played.skillId).toBe(intent.skillId);
      expect(played.targetIds).toEqual(intent.targetIds);
    }
  });

  it("une intention jouée disparaît de la liste", () => {
    const { cm, enemies } = setup(["gardien", "lame"], ["gobelin_thesauriseur", "percepteur_os"], 3);
    cm.start();
    passUntil(cm, enemies[0].uid);
    cm.playAiTurn();
    expect(cm.intents().map((i) => i.unitId)).not.toContain(enemies[0].uid);
  });

  it("même seed, mêmes intentions", () => {
    const a = setup(["gardien", "lame", "pretresse"], ["mimique", "gobelin_thesauriseur", "percepteur_os"], 42);
    const b = setup(["gardien", "lame", "pretresse"], ["mimique", "gobelin_thesauriseur", "percepteur_os"], 42);
    a.cm.start();
    b.cm.start();
    expect(a.cm.intents()).toEqual(b.cm.intents());
  });

  it("une provocation posée après l'annonce détourne le coup : l'ennemi choisit de nouveau", () => {
    // Le Squelette, en position 3, tire à l'arbalète sur n'importe quel héros : on attend qu'il annonce la Lame.
    const archer = "e3_percepteur_os";
    const { cm, heroes, actions } = findSeed(["gardien", "lame"], ["mimique", "gobelin_thesauriseur", "percepteur_os"],
      (i) => i.unitId === archer && i.skillId === "carreau" && i.targetIds[0] === "h2_lame");
    const [gardien] = heroes;
    addStatus(gardien, db.status("provocation"), 5, 0, gardien.uid, cm.ctx);
    passUntil(cm, archer);
    expect(cm.round).toBe(1);
    cm.playAiTurn();
    expect(actions.at(-1)!.unitId).toBe(archer);
    expect(actions.at(-1)!.targetIds).toEqual([gardien.uid]);
  });

  it("un ennemi étourdi perd son intention", () => {
    const { cm, enemies, bus } = setup(["gardien"], ["gobelin_thesauriseur"], 5);
    const gobelin = enemies[0];
    cm.start();
    expect(cm.intents().map((i) => i.unitId)).toEqual([gobelin.uid]);
    addStatus(gobelin, db.status("etourdissement"), 1, 0, "x", cm.ctx);
    let skipped = false;
    let afterSkip: IntentInfo[] | null = null;
    bus.on("turn_skipped", () => { skipped = true; });
    bus.on("intents_changed", (e) => { if (skipped && !afterSkip) afterSkip = e.intents; });
    for (let i = 0; i < 6 && !skipped; i++) {
      if (cm.active!.side === "hero") cm.act({ type: "pass" });
      else cm.playAiTurn(); // le Gobelin jouait déjà avant l'étourdissement : il sera étourdi au round suivant
    }
    expect(skipped).toBe(true);
    expect(afterSkip).toEqual([]);
  });

  it("famille d'intention selon la compétence", () => {
    expect(skillIntentKind(db.skill("coup_bas"))).toBe("attack");
    expect(skillIntentKind(db.skill("pluie_or"))).toBe("attack_aoe");
    expect(skillIntentKind(db.skill("priere_soin"))).toBe("heal");
    expect(skillIntentKind(db.skill("fureur"))).toBe("buff");
  });
});
