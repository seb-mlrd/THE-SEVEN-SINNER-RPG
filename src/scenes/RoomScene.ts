// Salles hors combat (loot, soin, compagnon) et récompenses de combat. Retour à la carte ou au hall ensuite.
import Phaser from "phaser";
import { t } from "../core/i18n";
import { collectGold, collectItem, healParty, recruitHero, replaceRunSlot, type Rewards } from "../core/rooms";
import { completeRoom, finishDungeon, type RoomContent } from "../core/run";
import type { ItemStack } from "../core/types";
import { itemTooltipText } from "./ItemTooltip";
import { playMusic } from "./music";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, W, panel, text } from "./ui";

export type RoomSceneContent = RoomContent | { kind: "rewards"; rewards: Rewards };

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

  constructor() {
    super("RoomScene");
  }

  create(data: RoomSceneData): void {
    this.nodeId = data.nodeId;
    this.pending = [];
    this.lines = [];
    this.dynamic = [];
    this.tooltip = new Tooltip(this);
    playMusic(this, "dungeon");
    panel(this, 60, 30, W - 120, 300);
    const c = data.content;
    text(this, W / 2, 44, t(`roomScene.title.${c.kind}`), { size: 14, origin: 0.5, originY: 0, color: COLORS.gold });
    text(this, W / 2, 66, t(`roomScene.desc.${c.kind}`), { size: 9, origin: 0.5, originY: 0, color: COLORS.dim, wrap: W - 160 });

    switch (c.kind) {
      case "loot":
      case "rewards":
        this.receive(c.rewards);
        break;
      case "heal":
        healParty(session.db, session.state, c.percent);
        this.lines.push({ text: t("roomScene.healed", { percent: c.percent }) });
        this.render();
        break;
      case "companion":
        if (c.offer.kind === "recruit") {
          recruitHero(session.db, session.state, c.offer.heroId);
          this.lines.push({ text: t("roomScene.recruited", { name: session.db.hero(c.offer.heroId).name }) });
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
    let y = 96;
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
      this.track(new Button(this, W / 2 - 60, 296, 120, 24, t("roomScene.continue"), () => this.leave()));
    }
  }

  private leave(): void {
    const { db, state } = session;
    const final = completeRoom(db, state, this.nodeId);
    if (!final) {
      this.scene.start("MapScene", {});
      return;
    }
    const outcome = finishDungeon(db, state);
    session.save();
    const message = outcome.sinDefeated
      ? t("hall.sinDefeated", { sin: db.sins.find((s) => s.id === outcome.sinDefeated)!.name, gold: outcome.gold })
      : t("hall.dungeonCleared", { dungeon: outcome.dungeon, gold: outcome.gold });
    this.scene.start("HallScene", { message });
  }
}
