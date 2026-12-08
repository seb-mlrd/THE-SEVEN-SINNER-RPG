// Salles hors combat (loot, soin, compagnon) et récompenses de combat. Retour à la carte ou au hall ensuite.
import Phaser from "phaser";
import { roomVariant } from "../core/flavor";
import { findHero } from "../core/GameState";
import { capitalize, hasText, t, variantCount } from "../core/i18n";
import { fullName } from "../core/names";
import { collectGold, collectItem, healParty, recruitHero, replaceRunSlot, type Rewards } from "../core/rooms";
import { completeRoom, finishDungeon, type RoomContent } from "../core/run";
import type { ItemStack } from "../core/types";
import type { HallReport } from "./ReportDialog";
import { itemTooltipText } from "./ItemTooltip";
import { playMusic } from "./music";
import { progressSections } from "./progressText";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, W, goTo, panel, text } from "./ui";

/**
 * `rewards` : après un combat gagné ; `bossId` = boss vaincu, pour ses derniers mots ; `notes` = Corruption gagnée.
 * `outcome` : issue d'une tentation, déjà appliquée par core/temptations ; `enemyIds` = combat imprévu à lancer.
 */
export type RoomSceneContent =
  | Exclude<RoomContent, { kind: "temptation" }>
  | { kind: "rewards"; rewards: Rewards; bossId?: string; notes?: string[] }
  | { kind: "outcome"; title: string; desc: string; lines: string[]; items: ItemStack[]; enemyIds?: string[] };

export interface RoomSceneData {
  nodeId: string;
  content: RoomSceneContent;
}

export class RoomScene extends Phaser.Scene {
  private nodeId = "";
  private pending: ItemStack[] = [];
  /** Compte rendu de la salle ; une ligne qui parle d'un objet porte son id pour afficher son infobulle. */
  private lines: { text: string; itemId?: string }[] = [];
  private dynamic: Phaser.GameObjects.GameObject[] = [];
  private tooltip!: Tooltip;
  /** Haut du compte rendu : sous la description, qui peut faire plusieurs lignes. */
  private linesTop = 96;
  /** Combat imprévu d'une tentation : le bouton de sortie le lance au lieu de revenir à la carte. */
  private fightAfter: string[] | null = null;

  constructor() {
    super("RoomScene");
  }

  create(data: RoomSceneData): void {
    this.nodeId = data.nodeId;
    this.pending = [];
    this.lines = [];
    this.dynamic = [];
    this.fightAfter = null;
    this.tooltip = new Tooltip(this);
    playMusic(this, "dungeon");
    panel(this, 60, 30, W - 120, 300);
    const c = data.content;
    const flavor = this.flavor(c);
    text(this, W / 2, 44, flavor.title, { size: 14, origin: 0.5, originY: 0, color: COLORS.gold });
    const desc = text(this, W / 2, 66, flavor.desc, { size: 9, origin: 0.5, originY: 0, color: COLORS.dim, wrap: W - 160 }).setAlign("center");
    this.linesTop = Math.max(96, desc.y + desc.height + 10);

    switch (c.kind) {
      case "loot":
        this.receive(c.rewards);
        break;
      case "rewards":
        for (const note of c.notes ?? []) this.lines.push({ text: note });
        this.receive(c.rewards);
        break;
      case "outcome":
        this.fightAfter = c.enemyIds ?? null;
        for (const line of c.lines) this.lines.push({ text: line });
        this.pending = c.items.map((st) => ({ ...st }));
        this.processPending();
        break;
      case "heal":
        healParty(session.db, session.state, c.percent);
        this.lines.push({ text: t("roomScene.healed", { percent: c.percent }) });
        this.render();
        break;
      case "companion":
        if (c.offer.kind === "recruit") {
          const hero = findHero(session.state, recruitHero(session.db, session.state, c.offer.heroId));
          const heroClass = hasText(`heroClass.${hero.heroId}.definite`) ? t(`heroClass.${hero.heroId}.definite`) : session.db.hero(hero.heroId).name;
          this.lines.push({ text: t("roomScene.recruited", { name: fullName(hero), class: heroClass }) });
          if (hasText(`hero.${hero.heroId}.recruit`)) this.lines.push({ text: t(`hero.${hero.heroId}.recruit`) });
          this.render();
        } else {
          this.offerBonus(c.offer.itemId);
        }
        break;
      case "combat":
        this.render();
        break;
    }
  }

  /** Titre et description : une variante tirée avec la seed pour le repos et le coffre, les derniers mots d'un boss. */
  private flavor(c: RoomSceneContent): { title: string; desc: string } {
    if (c.kind === "heal" || c.kind === "loot") {
      const n = roomVariant(session.state.run!, this.nodeId, c.kind, variantCount(`roomScene.${c.kind}`, ".title"));
      return { title: t(`roomScene.${c.kind}.${n}.title`), desc: t(`roomScene.${c.kind}.${n}.desc`) };
    }
    if (c.kind === "rewards" && c.bossId && hasText(`monster.${c.bossId}.death`)) {
      return { title: t("roomScene.title.rewards"), desc: t(`monster.${c.bossId}.death`) };
    }
    if (c.kind === "outcome") return { title: c.title, desc: c.desc };
    return { title: t(`roomScene.title.${c.kind}`), desc: t(`roomScene.desc.${c.kind}`) };
  }

  private receive(rewards: Rewards): void {
    if (rewards.gold > 0) {
      collectGold(session.state, rewards.gold);
      this.lines.push({ text: t("roomScene.gold", { gold: rewards.gold }) });
    }
    if (rewards.items.length === 0 && rewards.gold === 0) this.lines.push({ text: t("roomScene.nothing") });
    this.pending = rewards.items.map((s) => ({ ...s }));
    this.processPending();
  }

  /** Range les objets un par un ; s'arrête pour demander quoi faire quand l'inventaire est plein. */
  private processPending(): void {
    const { db, state } = session;
    while (this.pending.length > 0) {
      const next = this.pending[0];
      const leftover = collectItem(db, state, next.itemId, next.qty);
      const stored = next.qty - leftover;
      if (stored > 0) this.lines.push({ text: t("roomScene.itemTaken", { item: db.item(next.itemId).name, qty: stored }), itemId: next.itemId });
      if (leftover > 0) {
        next.qty = leftover;
        this.render();
        this.askOverflow(next);
        return;
      }
      this.pending.shift();
    }
    this.render();
  }

  private askOverflow(stack: ItemStack): void {
    const { db, state } = session;
    const item = db.item(stack.itemId);
    this.track(text(this, W / 2, 190, t("roomScene.full", { item: item.name }), { size: 9, origin: 0.5, originY: 0, color: COLORS.blood }));
    state.runInventory.forEach((s, i) => {
      const label = s ? t("roomScene.replace", { item: db.item(s.itemId).name }) : "";
      const x = 76 + (i % 4) * 124, y = 208 + Math.floor(i / 4) * 26;
      const b = this.track(new Button(this, x, y, 120, 22, label, () => {
        replaceRunSlot(db, state, i, stack.itemId, stack.qty);
        this.lines.push({ text: t("roomScene.replaced", { old: db.item(s!.itemId).name, item: item.name }), itemId: item.id });
        this.pending.shift();
        this.processPending();
      }, 8));
      if (s) this.itemHover(b, s.itemId, x, y - 2);
    });
    const discard = this.track(new Button(this, W / 2 - 80, 266, 160, 22, t("roomScene.discard", { item: item.name }), () => {
      this.lines.push({ text: t("roomScene.discarded", { item: item.name }), itemId: item.id });
      this.pending.shift();
      this.processPending();
    }));
    this.itemHover(discard, item.id, W / 2 - 80, 264);
  }

  private offerBonus(itemId: string): void {
    const { db, state } = session;
    this.render(false);
    this.track(new Button(this, W / 2 - 170, 200, 160, 26, t("roomScene.bonusHeal"), () => {
      healParty(db, state, 100);
      this.lines.push({ text: t("roomScene.healed", { percent: 100 }) });
      this.render();
    }));
    const bonus = this.track(new Button(this, W / 2 + 10, 200, 160, 26, t("roomScene.bonusItem", { item: db.item(itemId).name }), () => {
      this.pending = [{ itemId, qty: 1 }];
      this.processPending();
    }));
    this.itemHover(bonus, itemId, W / 2 + 10, 198);
  }

  /** Infobulle de l'objet au survol du bouton, posée au-dessus de (x, y). */
  private itemHover(button: Button, itemId: string, x: number, y: number): void {
    button.onHover(() => this.tooltip.show(itemTooltipText(session.db, session.db.item(itemId)), x, y), () => this.tooltip.hide());
  }

  private track<T extends Phaser.GameObjects.GameObject>(o: T): T {
    this.dynamic.push(o);
    return o;
  }

  private render(withContinue = true): void {
    this.tooltip.hide(); // le bouton survolé va disparaître
    for (const o of this.dynamic) o.destroy();
    this.dynamic = [];
    let y = this.linesTop;
    for (const line of this.lines) {
      const label = this.track(text(this, W / 2, y, line.text, { size: 9, origin: 0.5, originY: 0, wrap: W - 160, color: line.itemId ? COLORS.gold : COLORS.text }));
      if (line.itemId) {
        // Survoler la ligne d'un objet ouvre son infobulle, juste en dessous.
        const item = session.db.item(line.itemId);
        const top = y;
        label.setInteractive({ useHandCursor: false })
          .on("pointerover", () => this.tooltip.show(itemTooltipText(session.db, item), W / 2 - 118, top + label.height + 4, 0, 0))
          .on("pointerout", () => this.tooltip.hide());
      }
      y += label.height + 2;
    }
    if (withContinue && this.pending.length === 0) {
      const enemyIds = this.fightAfter;
      if (enemyIds) this.track(new Button(this, W / 2 - 60, 296, 120, 24, t("temptation.fight"), () => goTo(this, "CombatScene", { nodeId: this.nodeId, enemyIds })));
      else this.track(new Button(this, W / 2 - 60, 296, 120, 24, t("roomScene.continue"), () => this.leave()));
    }
  }

  private leave(): void {
    const { db, state } = session;
    const final = completeRoom(db, state, this.nodeId);
    if (!final) {
      goTo(this, "MapScene", {});
      return;
    }
    const outcome = finishDungeon(db, state);
    session.save();
    const sinLines: string[] = [];
    let sinColor: string = COLORS.gold;
    if (outcome.sinDefeated) {
      const sin = db.sins.find((s) => s.id === outcome.sinDefeated)!;
      const remaining = db.sins.length - state.defeatedSins.length;
      const defeated = hasText(`sin.${sin.id}.defeated`) ? t(`sin.${sin.id}.defeated`) : capitalize(sin.name);
      const left = remaining > 0 ? t("hall.sinsRemaining", { count: hasText(`number.${remaining}`) ? t(`number.${remaining}`) : remaining }) : t("hall.sinsRemaining.none");
      sinLines.push(`${defeated} ${left}`);
      sinColor = sin.color;
    }
    const report: HallReport = {
      title: t("hall.return.title"),
      intro: t("hall.return.text"),
      sections: [
        { heading: t("report.sin"), color: sinColor, lines: sinLines },
        { heading: t("report.loot"), color: COLORS.gold, lines: [t("hall.dungeonCleared", { dungeon: outcome.dungeon, gold: outcome.gold })] },
        ...progressSections(db, state, outcome.levelUps, outcome.milestones),
      ],
    };
    goTo(this, "HallScene", { report });
  }
}
