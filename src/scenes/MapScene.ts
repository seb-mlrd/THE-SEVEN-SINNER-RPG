// Carte du donjon : graphe, position actuelle, salles accessibles ; panneau de l'équipe (ordre modifiable).
import Phaser from "phaser";
import { corruptionOf } from "../core/corruption";
import { heroCharacter, markDungeonIntroSeen, swapPartyPositions } from "../core/GameState";
import type { MapNode } from "../core/dungeon/MapGenerator";
import { sinForDungeon } from "../core/dungeon/encounters";
import { t } from "../core/i18n";
import { accessibleNodes, roomContent, runMap } from "../core/run";
import { Dialog } from "./Dialog";
import { GameMenu } from "./GameMenu";
import { itemTooltipText } from "./ItemTooltip";
import { dungeonLore, dungeonTitle } from "./lore";
import { playMusic } from "./music";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, H, ROOM_COLORS, bar, goTo, panel, text } from "./ui";

const MAP_X = 250;       // centre horizontal du graphe
const FLOOR_GAP = 31;
const ROOM_GAP = 70;
const NODE = 16;
/** Panneau de l'équipe et du sac, à droite : assez large pour « Potion de soin ×3 ». */
const PANEL_W = 198;
const PANEL_X = 640 - 6 - PANEL_W;

export class MapScene extends Phaser.Scene {
  private selectedPartyIndex: number | null = null;

  constructor() {
    super("MapScene");
  }

  create(data: { selected?: number } = {}): void {
    this.selectedPartyIndex = data.selected ?? null;
    const { db, state } = session;
    const run = state.run;
    if (!run) { this.scene.start("HallScene"); return; }
    session.save(); // sauvegarde automatique entre les salles
    playMusic(this, "dungeon");

    const map = runMap(db, run);
    const accessible = new Set(accessibleNodes(db, run).map((n) => n.id));
    const visited = new Set(run.visited);
    const sin = sinForDungeon(db, run.dungeon);

    text(this, 8, 6, dungeonTitle(db, run.dungeon), { size: 12, color: COLORS.gold });
    if (sin) text(this, 8, 22, t("map.sin", { sin: sin.name }), { size: 9, color: COLORS.dim });
    text(this, 8, 36, t("map.gold", { gold: run.gold }), { size: 9, color: COLORS.gold });
    this.drawLegend();
    new Button(this, PANEL_X - 56, 6, 50, 16, t("hall.menu"), () => new GameMenu(this, { from: "MapScene" }), 8);

    const pos = (n: MapNode) => ({
      x: MAP_X + (n.index - (map.floors[n.floor - 1].length - 1) / 2) * ROOM_GAP,
      y: H - 22 - (n.floor - 1) * FLOOR_GAP,
    });

    const g = this.add.graphics();
    for (const floor of map.floors) for (const n of floor) for (const id of n.next) {
      const a = pos(n), b = pos(map.floors[n.floor].find((x) => x.id === id)!);
      const onPath = visited.has(n.id) && (visited.has(id) || accessible.has(id));
      g.lineStyle(1, onPath ? 0x8a7f5c : 0x3a332e, 1);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }

    for (const floor of map.floors) for (const n of floor) {
      const { x, y } = pos(n);
      const isCurrent = run.currentNodeId === n.id;
      const isAccessible = accessible.has(n.id);
      const rect = this.add.rectangle(x, y, NODE, NODE, ROOM_COLORS[n.type]).setStrokeStyle(isCurrent ? 2 : 1, isCurrent ? 0xffffff : isAccessible ? COLORS.highlight : 0x000000);
      if (!isAccessible && !isCurrent) rect.setAlpha(visited.has(n.id) ? 0.35 : 0.75);
      text(this, x, y, t(`room.glyph.${n.type}`), { size: 9, origin: 0.5, color: "#0b0a0c" });
      if (isAccessible) {
        this.tweens.add({ targets: rect, scale: 1.2, duration: 600, yoyo: true, repeat: -1 });
        rect.setInteractive({ useHandCursor: true }).on("pointerdown", () => this.enter(n.id));
      }
    }

    this.drawParty();
    if (!run.introSeen) this.showIntro();
  }

  /** Entrée dans le donjon : son nom et une phrase, une seule fois par run. */
  private showIntro(): void {
    const { db, state } = session;
    const run = state.run!;
    const lore = dungeonLore(db, run.dungeon);
    markDungeonIntroSeen(state);
    session.save();
    if (!lore) return;
    new Dialog(this, { title: dungeonTitle(db, run.dungeon), body: lore.intro, buttons: [{ label: t("map.enter"), onClick: () => {} }] });
  }

  private drawLegend(): void {
    const types = ["monsters", "elite", "boss", "loot", "heal", "companion", "temptation"] as const;
    types.forEach((type, i) => {
      const y = 62 + i * 14;
      this.add.rectangle(14, y, 10, 10, ROOM_COLORS[type]);
      text(this, 24, y, t(`room.${type}`), { size: 8, originY: 0.5, color: COLORS.dim });
    });
    text(this, 8, 164, t("map.help"), { size: 8, color: COLORS.dim, wrap: 120 });
  }

  /** L'ordre de l'équipe se change entre deux salles : cliquer deux héros pour les échanger. */
  private drawParty(): void {
    const { db, state } = session;
    const run = state.run!;
    const x0 = PANEL_X;
    panel(this, x0, 6, PANEL_W, 20 + state.party.length * 44);
    text(this, x0 + 6, 10, t("map.party"), { size: 9, color: COLORS.gold });
    state.party.forEach((uid, i) => {
      const c = heroCharacter(db, state, uid);
      const rs = run.heroes[uid];
      const y = 26 + i * 44;
      const ko = !rs || rs.hp <= 0;
      new Button(this, x0 + 4, y, PANEL_W - 8, 40, "", () => this.onPartyClick(i)).setSelected(this.selectedPartyIndex === i);
      text(this, x0 + 10, y + 4, `${i + 1}. ${c.name}${ko ? ` — ${t("map.ko")}` : ""}`, { size: 9, color: ko ? COLORS.dim : COLORS.text });
      bar(this, x0 + 10, y + 18, 120, 5, (rs?.hp ?? 0) / c.getStat("maxHp"), COLORS.hpBar);
      bar(this, x0 + 10, y + 26, 120, 3, (rs?.mana ?? 0) / Math.max(1, c.getStat("maxMana")), COLORS.manaBar);
      text(this, x0 + 134, y + 16, `${rs?.hp ?? 0}/${c.getStat("maxHp")}`, { size: 8, color: COLORS.dim });
      const corruption = corruptionOf(state, uid);
      if (corruption > 0) text(this, x0 + 134, y + 26, t("map.corruption", { corruption }), { size: 8, color: COLORS.blood });
    });
    this.drawBag(x0, 32 + state.party.length * 44);
  }

  /** Le sac du run : 8 cases en 2 colonnes, avec l'infobulle de chaque objet au survol (à gauche du panneau). */
  private drawBag(x0: number, y0: number): void {
    const { db, state } = session;
    const rows = Math.ceil(state.runInventory.length / 2);
    panel(this, x0, y0, PANEL_W, 20 + rows * 20);
    const used = state.runInventory.filter((s) => s !== null).length;
    text(this, x0 + 6, y0 + 4, t("map.inventory", { used }), { size: 9, color: COLORS.gold });
    const tooltip = new Tooltip(this);
    state.runInventory.forEach((s, i) => {
      const bw = (PANEL_W - 10) / 2;
      const x = x0 + 4 + (i % 2) * (bw + 2), y = y0 + 18 + Math.floor(i / 2) * 20;
      const label = s ? `${db.item(s.itemId).name}${s.qty > 1 ? ` ×${s.qty}` : ""}` : t("inventory.empty");
      const b = new Button(this, x, y, bw, 18, label, () => {}, 8).setEnabled(s !== null).oneLine();
      if (s) b.onHover(() => tooltip.show(itemTooltipText(db, db.item(s.itemId)), x0 - 4, y, 1, 0), () => tooltip.hide());
    });
  }

  private onPartyClick(index: number): void {
    if (this.selectedPartyIndex === null) {
      this.scene.restart({ selected: index });
      return;
    }
    swapPartyPositions(session.state, this.selectedPartyIndex, index);
    this.scene.restart({});
  }

  private enter(nodeId: string): void {
    const content = roomContent(session.db, session.state, nodeId);
    if (content.kind === "combat") goTo(this, "CombatScene", { nodeId, enemyIds: content.enemyIds });
    else if (content.kind === "temptation") goTo(this, "TemptationScene", { nodeId, temptationId: content.temptationId });
    else goTo(this, "RoomScene", { nodeId, content });
  }
}
