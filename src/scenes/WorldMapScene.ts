// Carte du gouffre, ouverte depuis le menu : les sept péchés, leurs donjons jusqu'à leur boss, puis le Manoir.
// L'état (donjons finis, prochain) vient de core/worldMap ; les péchés pas encore atteints gardent leurs secrets.
import Phaser from "phaser";
import { t } from "../core/i18n";
import { manorOpen, worldRoute, type WorldSin } from "../core/worldMap";
import type { RouteStep } from "../core/dungeon/encounters";
import { dungeonLore, dungeonTitle } from "./lore";
import { playMusic } from "./music";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, W, goTo, panel, text } from "./ui";

interface WorldMapData {
  back?: "HallScene" | "MapScene";
  hero?: string;
}

const COL_X0 = 46, COL_STEP = 78;
const NODE_Y0 = 118, NODE_STEP = 50;
const NODE = 18, BOSS_NODE = 26;
const MANOR_X = 600;
const ACTIONS_Y = 320;
const PATH_DONE = 0x8a7f5c, PATH_LATER = 0x3a332e;

const color = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

/** Couleur du péché assombrie vers le fond, opaque : le chemin ne transparaît pas à travers un donjon purgé. */
function darkened(hex: string, amount = 0.65): number {
  const c = Phaser.Display.Color.HexStringToColor(hex);
  const bg = Phaser.Display.Color.ValueToColor(COLORS.panel);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * amount);
  return Phaser.Display.Color.GetColor(mix(c.red, bg.red), mix(c.green, bg.green), mix(c.blue, bg.blue));
}

export class WorldMapScene extends Phaser.Scene {
  private tooltip!: Tooltip;

  constructor() {
    super("WorldMapScene");
  }

  create(data: WorldMapData): void {
    const { db, state } = session;
    const back = data.back ?? "HallScene";
    playMusic(this, back === "MapScene" ? "dungeon" : "hall");
    this.tooltip = new Tooltip(this);

    text(this, 8, 6, t("world.title"), { size: 14, color: COLORS.gold });
    const here = t(state.run ? "world.inside" : "world.next", { dungeon: dungeonTitle(db, state.dungeon) });
    text(this, W - 8, 10, here, { size: 8, origin: 1, originY: 0, color: COLORS.dim });
    panel(this, 6, 30, W - 12, 284);

    const world = worldRoute(db, state.dungeon);
    const pos = (sinIndex: number, step: number) => ({ x: COL_X0 + sinIndex * COL_STEP, y: NODE_Y0 + step * NODE_STEP });
    const manorY = NODE_Y0 + NODE_STEP;
    this.drawPaths(world, pos, manorY);
    world.forEach((w, i) => this.drawSin(w, i, pos));
    this.drawManor(manorY);

    new Button(this, W - 128, ACTIONS_Y, 120, 28, t("world.back"), () => goTo(this, back, back === "HallScene" ? { selected: data.hero } : {}));
  }

  /** Le chemin : chaque péché descend vers son boss, puis repart vers le péché suivant ; le dernier boss mène au Manoir. */
  private drawPaths(world: WorldSin[], pos: (s: number, d: number) => { x: number; y: number }, manorY: number): void {
    const g = this.add.graphics(); // créé avant les donjons : il passe dessous
    const segment = (a: { x: number; y: number }, b: { x: number; y: number }, done: boolean) => {
      g.lineStyle(done ? 2 : 1, done ? PATH_DONE : PATH_LATER, 1);
      g.lineBetween(a.x, a.y, b.x, b.y);
    };
    world.forEach((w, i) => {
      w.steps.forEach((_, j) => {
        if (j > 0) segment(pos(i, j - 1), pos(i, j), w.steps[j - 1].status === "cleared");
      });
      const last = w.steps.length - 1;
      const cleared = w.steps[last].status === "cleared";
      if (i + 1 < world.length) segment(pos(i, last), pos(i + 1, 0), cleared);
      else segment(pos(i, last), { x: MANOR_X, y: manorY }, cleared);
    });
  }

  private drawSin(w: WorldSin, i: number, pos: (s: number, d: number) => { x: number; y: number }): void {
    const { db, state } = session;
    const x = pos(i, 0).x;
    const sinColor = w.reached ? w.sin.color : COLORS.dim;
    const defeated = state.defeatedSins.includes(w.sin.id);
    text(this, x, 82, w.sin.name, { size: 9, origin: 0.5, originY: 0, color: sinColor });
    if (defeated) text(this, x, 94, t("world.defeated"), { size: 7, origin: 0.5, originY: 0, color: COLORS.dim });

    w.steps.forEach((step, j) => {
      const { y } = pos(i, j);
      const boss = step.bossId !== null || j === w.steps.length - 1;
      const size = boss ? BOSS_NODE : NODE;
      const fill = step.status === "later" ? COLORS.panelLight : step.status === "cleared" ? darkened(w.sin.color) : color(w.sin.color);
      const node = this.add.rectangle(x, y, size, size, fill);
      if (step.status === "cleared") node.setStrokeStyle(1, color(w.sin.color));
      if (step.status === "later") node.setStrokeStyle(1, w.reached ? color(w.sin.color) : COLORS.border);
      if (step.status === "next") {
        node.setStrokeStyle(2, 0xffffff);
        this.tweens.add({ targets: node, scale: 1.18, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      }
      // Purgé : coche claire et grande sur fond sombre ; sinon numéro du donjon ou couronne du boss.
      if (step.status === "cleared") {
        text(this, x, y, "✓", { size: boss ? 16 : 13, origin: 0.5, originY: 0.5, color: w.sin.color }).setFontStyle("bold");
      } else if (boss) {
        // Couronne dessinée : le caractère ♛ est trop petit dans la police du jeu.
        const crown = step.status === "next" ? 0x0b0a0c : w.reached ? color(w.sin.color) : 0xa89f94;
        this.drawCrown(x, y, crown);
      } else {
        text(this, x, y, String(step.dungeon), { size: 8, origin: 0.5, originY: 0.5, color: step.status === "later" ? COLORS.dim : "#0b0a0c" }).setFontStyle("bold");
      }
      node.setInteractive({ useHandCursor: false })
        .on("pointerover", () => this.tooltip.show(this.stepInfo(w, step), x, y + size / 2 + 4, x > W / 2 ? 1 : 0, 0))
        .on("pointerout", () => this.tooltip.hide());
    });

    // Sous le boss : son nom, s'il est connu et que l'équipe a atteint son péché.
    const bossId = w.sin.bossId;
    const last = pos(i, w.steps.length - 1);
    const bossName = w.reached && bossId ? db.monster(bossId).name : t("world.unknownBoss");
    text(this, x, last.y + BOSS_NODE / 2 + 6, bossName, { size: 8, origin: 0.5, originY: 0, color: w.reached ? COLORS.text : COLORS.dim, wrap: COL_STEP - 6 }).setAlign("center");
  }

  /** Couronne à trois pointes, centrée sur (x, y), environ 16 × 12 pixels. */
  private drawCrown(x: number, y: number, fill: number): void {
    const g = this.add.graphics({ x, y });
    g.fillStyle(fill, 1);
    g.fillPoints([
      { x: -8, y: 5 }, { x: -8, y: -5 }, { x: -4, y: -1 }, { x: 0, y: -7 },
      { x: 4, y: -1 }, { x: 8, y: -5 }, { x: 8, y: 5 },
    ].map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
    g.fillRect(-8, 6, 16, 2); // bandeau
  }

  private stepInfo(w: WorldSin, step: RouteStep): { title: string; body: string; warning: null } {
    const { db, state } = session;
    if (!w.reached) return { title: t("map.titlePlain", { dungeon: step.dungeon }), body: t("world.unknown"), warning: null };
    const lore = dungeonLore(db, step.dungeon);
    const status = t(step.status === "next" && state.run ? "world.status.inside" : `world.status.${step.status}`);
    const bossId = w.steps.at(-1) === step ? w.sin.bossId : undefined;
    const boss = bossId ? t("hall.route.bossTip", { boss: db.monster(bossId).name }) : "";
    const body = [status, lore?.intro ?? "", boss].filter(Boolean).join("\n\n");
    return { title: dungeonTitle(db, step.dungeon), body, warning: null };
  }

  /** Le Manoir, au bout du chemin : sa porte reste close tant que les sept péchés gardent la route. */
  private drawManor(y: number): void {
    const { db, state } = session;
    const open = manorOpen(db, state.dungeon);
    const gate = this.add.rectangle(MANOR_X, y, 34, 46, open ? 0x3a2f22 : COLORS.panelLight).setStrokeStyle(open ? 2 : 1, COLORS.highlight);
    text(this, MANOR_X, y, open ? "✦" : "?", { size: 14, origin: 0.5, originY: 0.5, color: COLORS.gold });
    text(this, MANOR_X, y - 23 - 14, t("world.manor"), { size: 9, origin: 0.5, originY: 0, color: COLORS.gold });
    gate.setInteractive()
      .on("pointerover", () => this.tooltip.show({ title: t("world.manor"), body: t(open ? "world.manorOpen" : "world.manorTip"), warning: null }, MANOR_X, y + 28, 1, 0))
      .on("pointerout", () => this.tooltip.hide());
  }
}
