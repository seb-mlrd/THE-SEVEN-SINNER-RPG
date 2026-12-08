// Bestiaire, au hall : à gauche les monstres déjà affrontés sous leur péché, à droite le monstre choisi
// (son sprite au repos, puis sa description, ses statistiques, ses compétences et son butin).
import Phaser from "phaser";
import { bestiaryGroups } from "../core/bestiary";
import { t } from "../core/i18n";
import type { MonsterData, StatKey } from "../core/types";
import { UnitSprite } from "./combat/UnitSprite";
import { SPRITE_SCALE } from "./combat/UnitView";
import { effectLine } from "./ItemTooltip";
import { playMusic } from "./music";
import { session } from "./session";
import { skillInfoText } from "./skillInfo";
import { Tooltip } from "./Tooltip";
import { BOSS_COLOR, Button, COLORS, MONSTER_COLOR, W, goTo, panel, text } from "./ui";

interface BestiaryData {
  back?: "HallScene" | "MapScene"; // scène d'où le bestiaire est ouvert (le hall par défaut)
  selected?: string;   // monstre affiché
  hero?: string;       // héros sélectionné au hall, rendu au retour
}

const TOP = 30;
const BOTTOM = 314;
const SIDE_X = 6, SIDE_W = 170;
const DETAIL_X = 182, DETAIL_W = W - 6 - DETAIL_X;
const FOOT_Y = 168;                    // sol du sprite
const BOSS_SCALE = 2;                  // plus grand que les monstres, mais tient dans le cadre
const ACTIONS_Y = 320;
const ROW_H = 16, ROW_STEP = 18, HEADER_STEP = 16;
const STATS: StatKey[] = ["maxHp", "maxMana", "ad", "ap", "defense", "magicRes", "speed"];

/** Élément de la liste de gauche, à sa place dans la liste non défilée. */
interface SideRow {
  obj: Phaser.GameObjects.Text | Button;
  y: number;
}

export class BestiaryScene extends Phaser.Scene {
  private tooltip!: Tooltip;
  private detail!: Phaser.GameObjects.Container;
  private rows: SideRow[] = [];
  private buttons = new Map<string, Button>();
  private scroll = 0;

  constructor() {
    super("BestiaryScene");
  }

  create(data: BestiaryData): void {
    const { db } = session;
    this.tooltip = new Tooltip(this);
    this.rows = [];
    this.buttons.clear();
    this.scroll = 0;
    const back = data.back ?? "HallScene";
    playMusic(this, back === "MapScene" ? "dungeon" : "hall");

    text(this, 8, 6, t("bestiary.title"), { size: 14, color: COLORS.gold });
    text(this, W - 8, 10, t("bestiary.subtitle"), { size: 8, origin: 1, originY: 0, color: COLORS.dim });
    panel(this, SIDE_X, TOP, SIDE_W, BOTTOM - TOP);
    panel(this, DETAIL_X, TOP, DETAIL_W, BOTTOM - TOP);
    this.detail = this.add.container(0, 0);

    const groups = bestiaryGroups(db, session.state);
    this.drawSidebar(groups);
    const first = groups.flatMap((g) => g.monsters)[0];
    const start = data.selected && db.monsters.has(data.selected) ? data.selected : first?.id;
    if (start) this.select(start);
    else text(this, DETAIL_X + DETAIL_W / 2, (TOP + BOTTOM) / 2, t("bestiary.empty"), { size: 9, origin: 0.5, originY: 0.5, color: COLORS.dim, wrap: DETAIL_W - 40 }).setAlign("center");

    new Button(this, W - 128, ACTIONS_Y, 120, 28, t("bestiary.back"), () => goTo(this, back, back === "HallScene" ? { selected: data.hero } : {}));
  }

  // ─── Liste de gauche ───────────────────────────────────────────

  private drawSidebar(groups: ReturnType<typeof bestiaryGroups>): void {
    let y = TOP + 6;
    for (const group of groups) {
      const title = group.sin?.name ?? t("bestiary.loose");
      this.rows.push({ obj: text(this, SIDE_X + 6, y, title, { size: 9, color: group.sin?.color ?? COLORS.text }), y });
      y += HEADER_STEP;
      if (group.monsters.length === 0) {
        this.rows.push({ obj: text(this, SIDE_X + 12, y, t("bestiary.none"), { size: 8, color: COLORS.dim }), y });
        y += ROW_STEP;
      }
      for (const m of group.monsters) {
        const label = m.tier === "boss" ? t("bestiary.bossMark", { name: m.name }) : m.name;
        const button = new Button(this, SIDE_X + 8, y, SIDE_W - 16, ROW_H, label, () => this.select(m.id), 8).oneLine();
        this.buttons.set(m.id, button);
        this.rows.push({ obj: button, y });
        y += ROW_STEP;
      }
      y += 4;
    }
    // La liste défile à la molette si elle dépasse le cadre.
    const overflow = Math.max(0, y - (BOTTOM - 4));
    this.input.on("wheel", (pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      if (pointer.x > SIDE_X + SIDE_W) return;
      this.scroll = Phaser.Math.Clamp(this.scroll + dy * 0.5, 0, overflow);
      this.layoutSidebar();
    });
    this.layoutSidebar();
  }

  private layoutSidebar(): void {
    for (const row of this.rows) {
      const y = row.y - this.scroll;
      row.obj.setY(y).setVisible(y >= TOP + 2 && y + ROW_H <= BOTTOM - 2);
    }
  }

  private select(id: string): void {
    for (const [mid, button] of this.buttons) button.setSelected(mid === id);
    this.tooltip.hide();
    this.detail.removeAll(true);
    this.drawDetail(session.db.monster(id));
  }

  // ─── Fiche de droite ───────────────────────────────────────────

  private drawDetail(m: MonsterData): void {
    const { db } = session;
    const boss = m.tier === "boss";
    const cx = DETAIL_X + DETAIL_W / 2;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.detail.add(o); return o; };

    // Sprite au repos sur une ombre ; un rectangle tient lieu de portrait s'il n'a pas encore de sprite.
    add(this.add.ellipse(cx, FOOT_Y, boss ? 70 : 48, 8, 0x000000, 0.45));
    const anim = UnitSprite.create(this, m.id, true);
    if (anim) {
      anim.sprite.setPosition(cx, FOOT_Y).setScale(boss ? BOSS_SCALE : SPRITE_SCALE);
      add(anim.sprite);
    } else {
      const h = boss ? 110 : 80;
      add(this.add.rectangle(cx, FOOT_Y, boss ? 70 : 46, h, boss ? BOSS_COLOR : MONSTER_COLOR).setOrigin(0.5, 1).setStrokeStyle(1, COLORS.border));
      add(text(this, cx, FOOT_Y - h / 2, t("bestiary.noSprite"), { size: 8, origin: 0.5, originY: 0.5, color: COLORS.dim }));
    }

    const x = DETAIL_X + 8, wrap = DETAIL_W - 16;
    const sin = m.sin ? db.sins.find((s) => s.id === m.sin) : undefined;
    const positions = m.positions.join("-");
    let y = FOOT_Y + 6;
    const line = (value: string, opts: { size?: number; color?: string } = {}): Phaser.GameObjects.Text => {
      const label = add(text(this, x, y, value, { size: opts.size ?? 8, color: opts.color ?? COLORS.text, wrap }));
      y += label.height + 2;
      return label;
    };

    const name = add(text(this, x, y, m.name, { size: 12, color: COLORS.gold }));
    const sub = !sin ? t("bestiary.noSin", { positions })
      : boss ? t("bestiary.boss", { sin: sin.name }) : t("bestiary.normal", { sin: sin.name, positions });
    add(text(this, x + name.width + 8, y + 3, sub, { size: 8, color: sin?.color ?? COLORS.dim }));
    y += name.height + 3;
    if (m.description) line(m.description, { color: COLORS.dim });

    line(t("bestiary.stats"), { color: COLORS.dim });
    const stats = STATS.filter((s) => s !== "maxMana" || m.baseStats.maxMana > 0)
      .map((s) => `${t(`stat.${s}`)} ${m.baseStats[s]}`).join(" · ");
    line(stats);

    // Compétences : une étiquette par compétence, la description au survol.
    const skillsLabel = add(text(this, x, y + 3, t("bestiary.skills"), { size: 8, color: COLORS.dim }));
    let sx = x + skillsLabel.width + 6;
    for (const id of m.skills) {
      const skill = db.skill(id);
      const w = Math.min(140, skill.name.length * 5 + 12);
      if (sx + w > DETAIL_X + DETAIL_W - 8) { sx = x + skillsLabel.width + 6; y += 18; }
      const b = add(new Button(this, sx, y, w, 16, skill.name, () => {}, 8).oneLine());
      b.onHover(() => this.tooltip.show(skillInfoText(db, skill), b.x, b.y, 0, 1), () => this.tooltip.hide());
      sx += w + 4;
    }
    y += 20;

    if (m.immovable) line(t("bestiary.immovable"));
    if (m.onRoundStart) line(t(`bestiary.roundStart.${m.onRoundStart.target}`, { effects: m.onRoundStart.effects.map((e) => effectLine(db, e)).join(", ") }));
    if (m.onCombatStart) line(t(`bestiary.combatStart.${m.onCombatStart.target}`, { effects: m.onCombatStart.effects.map((e) => effectLine(db, e)).join(", ") }));
    if (m.onHpBelow) line(t("bestiary.threshold", { percent: m.onHpBelow.percent, effects: m.onHpBelow.effects.map((e) => effectLine(db, e)).join(", ") }));
    if (m.onTurnStart?.length) line(t("bestiary.everyTurn", { effects: m.onTurnStart.map((e) => effectLine(db, e)).join(", ") }));
    if (m.gold) line(t("bestiary.gold", { min: m.gold.min, max: m.gold.max }), { color: COLORS.gold });
    if (m.loot?.length) {
      const items = m.loot.map((l) => t("bestiary.lootItem", { item: db.item(l.itemId).name, chance: Math.round(l.chance * 100) })).join(", ");
      line(t("bestiary.loot", { items }));
    }
  }
}
