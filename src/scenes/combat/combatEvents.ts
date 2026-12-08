// Réactions de la scène de combat aux événements du moteur : journal, animations, sons, ressenti des coups.
// Aucune règle ici : tout est déjà résolu par core/ quand l'événement arrive.
import type Phaser from "phaser";
import type { Character } from "../../core/Character";
import type { CombatManager } from "../../core/combat/CombatManager";
import type { EventBus, EventName, Handler } from "../../core/events";
import { hasText, t } from "../../core/i18n";
import type { DamageType } from "../../core/types";
import { session } from "../session";
import { playSfx } from "../sfx";
import { COLORS } from "../ui";
import type { CombatLog } from "./CombatLog";
import type { UnitView } from "./UnitView";

/** Ce que la scène prête aux réactions. */
export interface CombatEventHost {
  readonly scene: Phaser.Scene;
  readonly cm: CombatManager;
  readonly log: CombatLog;
  view(uid: string): UnitView | undefined;
  name(uid: string): string;
  /** Lance fn quand le coup en cours porte. */
  atImpact(fn: () => void): void;
  setImpactDelay(ms: number): void;
  /** Délai des déplacements : les unités qui avancent attendent la fin d'une animation de mort. */
  moveDelay: number;
  renderTurnOrder(): void;
  addSummoned(unit: Character): void;
}

/** Pause d'impact (« hitstop ») : animations et tweens figés un instant. Une seule à la fois. */
const HITSTOP_MS = 60;
const HEAVY_HITSTOP_MS = 110;
/** Un coup est lourd à partir de cette part des PV max de la cible. */
const HEAVY_HIT = 0.2;
let hitstopActive = false;

function hitStop(scene: Phaser.Scene, ms: number): void {
  if (hitstopActive) return;
  hitstopActive = true;
  scene.anims.pauseAll();
  scene.tweens.pauseAll();
  scene.time.delayedCall(ms, () => {
    scene.anims.resumeAll();
    scene.tweens.resumeAll();
    hitstopActive = false;
  });
}

/** Couleur du chiffre de dégâts : physique, magique, ou dégâts d'un statut. */
export function damageColor(damageType: DamageType, fromStatus: boolean): string {
  if (fromStatus) return COLORS.statusDamage;
  return damageType === "magic" ? COLORS.magic : COLORS.blood;
}

export function listenCombatEvents(bus: EventBus, host: CombatEventHost): void {
  hitstopActive = false; // une pause interrompue par la fin de la scène précédente ne bloque pas celle-ci
  const { db } = session;
  const { scene, log } = host;
  const view = (uid: string) => host.view(uid);
  const name = (uid: string) => host.name(uid);
  // Le moteur résout l'action d'un coup ; l'affichage de ses conséquences attend l'impact de l'animation.
  const onImpact = <K extends EventName>(type: K, handler: Handler<K>) => bus.on(type, (e) => host.atImpact(() => handler(e)));

  onImpact("round_started", (e) => log.push(t("log.round", { round: e.round })));
  bus.on("action_used", (e) => {
    const who = name(e.unitId);
    if (e.kind === "skill") {
      view(e.unitId)?.playAnim("attack");
      host.setImpactDelay(view(e.unitId)?.attackImpactMs() ?? 0);
      const skill = db.skill(e.skillId!);
      if (skill.targets.side !== "enemy" && !skill.effects.some((x) => x.type === "heal")) host.atImpact(() => playSfx(scene, "buff"));
    }
    if (e.kind === "skill") log.push(t("log.skill", { name: who, skill: db.skill(e.skillId!).name }));
    else if (e.kind === "item") log.push(t("log.item", { name: who, item: db.item(e.itemId!).name }));
    else if (e.kind === "swap") log.push(t("log.swap", { name: who, other: name(e.targetIds[0]) }));
    else log.push(t("log.pass", { name: who }));
  });
  onImpact("damage", (e) => {
    const target = view(e.targetId);
    const fromStatus = !!e.statusId;
    target?.floatText(`-${e.amount}`, damageColor(e.damageType, fromStatus));
    target?.playAnim("hit");
    target?.shake();
    if (fromStatus) {
      playSfx(scene, "hit_status");
    } else {
      const heavy = !!target && e.amount >= target.unit.getStat("maxHp") * HEAVY_HIT;
      playSfx(scene, e.damageType === "magic" ? "hit_magic" : "hit_physical");
      scene.cameras.main.shake(heavy ? 140 : 80, heavy ? 0.005 : 0.002);
      hitStop(scene, heavy ? HEAVY_HITSTOP_MS : HITSTOP_MS);
    }
    log.push(e.statusId
      ? t("log.damageStatus", { target: name(e.targetId), amount: e.amount, status: db.status(e.statusId).name })
      : t("log.damage", { target: name(e.targetId), amount: e.amount }));
  });
  onImpact("heal", (e) => {
    if (e.amount <= 0) return;
    view(e.targetId)?.floatText(`+${e.amount}`, COLORS.heal);
    playSfx(scene, "heal");
    log.push(t("log.heal", { target: name(e.targetId), amount: e.amount }));
  });
  onImpact("status_applied", (e) => log.push(t("log.status", { target: name(e.targetId), status: db.status(e.statusId).name })));
  onImpact("status_resisted", (e) => log.push(t("log.resisted", { target: name(e.targetId), status: db.status(e.statusId).name })));
  onImpact("turn_skipped", (e) => log.push(t("log.stunned", { name: name(e.unitId) })));
  onImpact("unit_died", (e) => {
    host.moveDelay = Math.max(host.moveDelay, view(e.unitId)?.fadeOut() ?? 0);
    playSfx(scene, "death");
    log.push(t("log.died", { name: name(e.unitId) }));
    host.renderTurnOrder();
  });
  onImpact("positions_changed", (e) => {
    e.heroIds.forEach((id, i) => view(id)?.moveToIndex(i, host.moveDelay));
    e.enemyIds.forEach((id, i) => view(id)?.moveToIndex(i, host.moveDelay));
    host.moveDelay = 0;
  });
  onImpact("item_stolen", (e) => {
    view(e.thiefId)?.playAnim("theft");
    view(e.thiefId)?.floatText(db.item(e.itemId).name, COLORS.gold);
    playSfx(scene, "steal");
    // Un voleur peut avoir sa propre réplique (le Thésaurier) ; sinon la ligne générique.
    const key = `monster.${view(e.thiefId)?.unit.data.id}.steal`;
    const item = db.item(e.itemId).name;
    log.push(hasText(key) ? t(key, { item }) : t("log.stolen", { name: name(e.thiefId), item }));
  });
  onImpact("item_devoured", (e) => {
    view(e.eaterId)?.playAnim("theft");
    view(e.eaterId)?.floatText(db.item(e.itemId).name, COLORS.statusDamage);
    playSfx(scene, "steal");
    const key = `monster.${view(e.eaterId)?.unit.data.id}.devour`;
    const item = db.item(e.itemId).name;
    log.push(hasText(key) ? t(key, { item }) : t("log.devoured", { name: name(e.eaterId), item }));
  });
  onImpact("heal_siphoned", (e) => log.push(t("log.siphoned", { name: name(e.toId), target: name(e.fromId), amount: e.amount })));
  onImpact("riposte", (e) => log.push(t("log.riposte", { name: name(e.unitId), target: name(e.targetId) })));
  onImpact("buff_copied", (e) => log.push(t("log.buffCopied", { name: name(e.unitId), target: name(e.fromId), status: db.status(e.statusId).name })));
  onImpact("skill_mimicked", (e) => {
    view(e.unitId)?.floatText(db.skill(e.skillId).name, COLORS.statusDamage);
    log.push(t("log.mimicked", { name: name(e.unitId), skill: db.skill(e.skillId).name }));
  });
  onImpact("items_returned", () => log.push(t("log.returned")));
  onImpact("unit_displaced", (e) => log.push(t(e.to > e.from ? "log.pushed" : "log.pulled", { target: name(e.targetId), to: e.to })));
  onImpact("displace_resisted", (e) => log.push(t("log.immovable", { target: name(e.targetId) })));
  // Renforts : la vue est créée tout de suite, à sa place dans la ligne ennemie.
  bus.on("unit_summoned", (e) => {
    const unit = host.cm.unit(e.unitId)!;
    host.addSummoned(unit);
    playSfx(scene, "summon");
    log.push(t("log.summoned", { name: name(e.sourceId), summon: name(unit.uid) }));
  });
  onImpact("hp_threshold", (e) => {
    const key = `monster.${host.cm.unit(e.unitId)?.data.id}.threshold`;
    if (hasText(key)) log.push(t(key));
  });
  onImpact("corruption_gained", (e) => log.push(t("log.corrupted", { target: name(e.targetId), amount: e.amount })));
}
