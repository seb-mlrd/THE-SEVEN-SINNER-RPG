// Hall : fiches des héros et équipement, coffre, inventaire de run, ordre de l'équipe, départ.
import Phaser from "phaser";
import { EQUIPMENT_SLOTS } from "../core/Character";
import { corruptionOf, vicesOf } from "../core/corruption";
import { sinForDungeon, sinRoute } from "../core/dungeon/encounters";
import {
  defaultSlotFor, equipFromChest, findHero, heroCharacter, markHallIntroSeen, moveChestToRun, moveRunToChest, swapPartyPositions, togglePartyMember, unequipToChest,
} from "../core/GameState";
import { hallVariant } from "../core/flavor";
import { t, variantCount } from "../core/i18n";
import { fullName } from "../core/names";
import { startRun } from "../core/run";
import { heroLevel, upgradeOffers } from "../core/progression";
import { STAT_KEYS } from "../core/stats";
import { viceLines } from "./corruptionText";
import { Dialog } from "./Dialog";
import { heroComparison, itemTooltipText } from "./ItemTooltip";
import { dungeonLore, dungeonTitle, sinDefinite } from "./lore";
import { playMusic } from "./music";
import { milestoneList } from "./progressText";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, W, goTo, panel, text } from "./ui";

/** Compte rendu affiché en arrivant au hall (fin de donjon, défaite). */
export interface HallReport {
  title: string;
  lines: string[];
}

interface HallData {
  selected?: string;
  report?: HallReport;
  page?: number;
}

const CHEST_PER_PAGE = 9;

// Grille de l'écran : en-tête, trois colonnes (équipe, fiche, coffre), sac, actions.
const TOP = 44;          // haut des trois colonnes
const COL_H = 208;       // hauteur des trois colonnes
const ROSTER_X = 6, ROSTER_W = 150;
const SHEET_X = 162, SHEET_W = 258;
const CHEST_X = 426, CHEST_W = 208;
const BAG_Y = 262;
const ACTIONS_Y = 320;

export class HallScene extends Phaser.Scene {
  private data_: HallData = {};
  private tooltip!: Tooltip;

  constructor() {
    super("HallScene");
  }

  create(data: HallData = {}): void {
    const { state } = session;
    if (state.run) { this.scene.start("MapScene", {}); return; }
    session.save(); // sauvegarde automatique au hall
    playMusic(this, "hall");
    const selected = data.selected && state.heroes.some((h) => h.uid === data.selected) ? data.selected : state.party[0];
    this.data_ = { ...data, selected };
    this.tooltip = new Tooltip(this);

    this.drawHeader();
    this.drawRoster(selected);
    this.drawSheet(selected);
    this.drawChest(selected, data.page ?? 0);
    this.drawRunInventory();
    this.drawActions(selected);

    if (!state.hallIntroSeen) this.showIntro();
    else if (data.report) new Dialog(this, { title: data.report.title, body: data.report.lines.join("\n\n"), buttons: [{ label: t("hall.continue"), onClick: () => {} }] });
  }

  /** Titre, route du péché, or et menu. */
  private drawHeader(): void {
    const { state } = session;
    text(this, 8, 6, t("hall.title"), { size: 14, color: COLORS.gold });
    this.drawRoute();
    new Button(this, W - 56, 6, 50, 16, t("hall.menu"), () => goTo(this, "BootScene"), 8);
    text(this, W - 64, 9, t("hall.gold", { gold: state.gold }), { size: 10, origin: 1, originY: 0, color: COLORS.gold });
  }

  /**
   * Route du péché en cours, sous le titre : ses donjons jusqu'au boss. Les donjons finis sont discrets,
   * le prochain est à la couleur du péché ; au survol, le nom et la phrase d'entrée du donjon.
   */
  private drawRoute(): void {
    const { db, state } = session;
    const sin = sinForDungeon(db, state.dungeon);
    let x = 8;
    if (sin) x += text(this, x, 26, t("hall.route", { sin: sin.name }), { size: 8, color: sin.color }).width + 6;
    sinRoute(db, state.dungeon).forEach((step, i) => {
      if (i > 0) x += text(this, x, 26, "›", { size: 8, color: COLORS.dim }).width + 5;
      const lore = dungeonLore(db, step.dungeon);
      const label = t(`hall.route.${step.status}`, { dungeon: step.dungeon }) + (step.bossId ? ` ${t("hall.route.boss")}` : "");
      const color = step.status === "next" ? sin?.color ?? COLORS.gold : step.status === "cleared" ? COLORS.dim : COLORS.text;
      const item = text(this, x, 26, label, { size: 8, color });
      if (step.status === "next") this.add.rectangle(x - 2, 24, item.width + 4, item.height + 3).setOrigin(0).setStrokeStyle(1, Phaser.Display.Color.HexStringToColor(color).color);
      const body = [lore?.name ?? dungeonTitle(db, step.dungeon), lore?.intro ?? "", step.bossId ? t("hall.route.bossTip", { boss: db.monster(step.bossId).name }) : ""].filter(Boolean).join("\n\n");
      item.setInteractive().on("pointerover", () => this.tooltip.show({ title: dungeonTitle(db, step.dungeon), body, warning: null }, item.x, 40, 0, 0)).on("pointerout", () => this.tooltip.hide());
      x += item.width + 5;
    });
  }

  /** Bas de l'écran : phrase d'ambiance à gauche, boutique et départ à droite. */
  private drawActions(selected: string): void {
    const { state } = session;
    const ambience = hallVariant(state, variantCount("hall.ambience"));
    if (ambience > 0) text(this, 8, ACTIONS_Y + 8, t(`hall.ambience.${ambience}`), { size: 8, color: COLORS.dim, wrap: W - 400 });
    new Button(this, W - 384, ACTIONS_Y, 120, 28, t("hall.milestones"), () => new Dialog(this, {
      title: t("hall.milestonesTitle"), body: milestoneList(session.db, session.state), width: 460, buttons: [{ label: t("hall.continue"), onClick: () => {} }],
    }));
    new Button(this, W - 256, ACTIONS_Y, 120, 28, t("hall.shop"), () => goTo(this, "ShopScene", { selected }));
    new Button(this, W - 128, ACTIONS_Y, 120, 28, t("hall.depart"), () => this.confirmDepart());
  }

  private update_(patch: HallData): void {
    session.save();
    this.scene.restart({ selected: this.data_.selected, page: this.data_.page, ...patch, report: undefined });
  }

  /** Première visite : accueil et aide, une seule fois. */
  private showIntro(): void {
    new Dialog(this, {
      title: t("hall.title"),
      body: `${t("hall.intro.text")}\n\n${t("hall.intro.help")}`,
      width: 460,
      buttons: [{ label: t("hall.intro.close"), onClick: () => { markHallIntroSeen(session.state); session.save(); } }],
    });
  }

  private confirmDepart(): void {
    const { db, state } = session;
    const sin = sinForDungeon(db, state.dungeon);
    new Dialog(this, {
      title: t("hall.confirm.title", { dungeon: state.dungeon }),
      body: t("hall.confirm.sin", { sin: sin ? sinDefinite(sin.id, sin.name) : "—" }),
      buttons: [
        { label: t("hall.confirm.go"), onClick: () => {
          startRun(db, state);
          session.save();
          goTo(this, "MapScene", {});
        } },
        { label: t("hall.confirm.stay"), onClick: () => {} },
      ],
    });
  }

  /** Biographie : seuls les héros de départ de chaque classe en ont une. */
  private biography(uid: string): string | null {
    const { db, state } = session;
    const hero = findHero(state, uid);
    const data = db.hero(hero.heroId);
    return hero.firstName === data.firstName && hero.lastName === data.lastName ? data.description : null;
  }

  private drawRoster(selected: string): void {
    const { db, state } = session;
    panel(this, ROSTER_X, TOP, ROSTER_W, COL_H);
    text(this, ROSTER_X + 6, TOP + 5, t("hall.party"), { size: 9, color: COLORS.gold });
    const x = ROSTER_X + 4, w = ROSTER_W - 8;
    for (let i = 0; i < 4; i++) {
      const uid = state.party[i];
      const y = TOP + 20 + i * 20;
      if (!uid) {
        text(this, x + 6, y + 4, t("hall.emptyPosition", { position: i + 1 }), { size: 8, color: COLORS.dim });
        continue;
      }
      const hero = findHero(state, uid);
      new Button(this, x, y, w, 18, `${i + 1}. ${hero.firstName} · ${db.hero(hero.heroId).name}`, () => this.update_({ selected: uid }), 8)
        .setSelected(uid === selected).oneLine();
    }
    // La réserve n'apparaît que s'il y a des héros hors de l'équipe.
    const bench = state.heroes.filter((h) => !state.party.includes(h.uid));
    if (bench.length > 0) {
      text(this, ROSTER_X + 6, TOP + 104, t("hall.bench"), { size: 8, color: COLORS.dim });
      bench.slice(0, 2).forEach((h, i) => {
        new Button(this, x, TOP + 116 + i * 20, w, 18, `${h.firstName} · ${db.hero(h.heroId).name}`, () => this.update_({ selected: h.uid }), 8)
          .setSelected(h.uid === selected).oneLine();
      });
    }
    const idx = state.party.indexOf(selected);
    const bottom = TOP + COL_H - 44;
    new Button(this, x, bottom, w / 2 - 1, 18, t("hall.forward"), () => { swapPartyPositions(state, idx, idx - 1); this.update_({}); }, 8).setEnabled(idx > 0);
    new Button(this, x + w / 2 + 1, bottom, w / 2 - 1, 18, t("hall.backward"), () => { swapPartyPositions(state, idx, idx + 1); this.update_({}); }, 8)
      .setEnabled(idx >= 0 && idx < state.party.length - 1);
    new Button(this, x, bottom + 21, w, 18, t(idx >= 0 ? "hall.removeFromParty" : "hall.addToParty"), () => {
      togglePartyMember(state, selected);
      this.update_({});
    }, 8);
  }

  /** Jauge de Corruption, en rouge dès qu'un vice est pris ; les vices et la règle au survol. */
  private drawCorruption(uid: string, x: number, y: number): void {
    const { db, state } = session;
    const { max, maxVices } = db.rules.corruption;
    const vices = vicesOf(state, uid);
    const label = text(this, x, y, t("hall.corruption", { corruption: corruptionOf(state, uid), max }) + (vices.length > 0 ? ` (${vices.length})` : ""), {
      size: 8, color: vices.length > 0 || corruptionOf(state, uid) > 0 ? COLORS.blood : COLORS.dim,
    });
    const body = [...(vices.length > 0 ? viceLines(db, vices) : [t("hall.noVice")]), "", t("hall.corruptionHelp", { max, maxVices })].join("\n");
    label.setInteractive();
    label.on("pointerover", () => this.tooltip.show({ title: t("hall.vices"), body, warning: null }, x, y + 12, 0, 0));
    label.on("pointerout", () => this.tooltip.hide());
  }

  private drawSheet(uid: string): void {
    const { db, state } = session;
    const c = heroCharacter(db, state, uid);
    const hero = findHero(state, uid);
    const data = db.hero(hero.heroId);
    const x = SHEET_X + 6;
    panel(this, SHEET_X, TOP, SHEET_W, COL_H);
    // Nom et titre : la biographie s'affiche au survol du nom.
    const name = text(this, x, TOP + 5, fullName(hero), { size: 10, color: COLORS.gold });
    text(this, x, TOP + 18, t("hall.heroTitle", { class: data.name, title: data.title }), { size: 8, color: COLORS.dim });
    // Niveau, et l'écran des compétences (signalé quand une amélioration attend d'être choisie).
    text(this, SHEET_X + SHEET_W - 6, TOP + 5, t("hall.level", { level: heroLevel(db, hero) }), { size: 9, origin: 1, originY: 0, color: COLORS.gold });
    const pending = upgradeOffers(db, state, uid).length > 0;
    new Button(this, SHEET_X + SHEET_W - 96, TOP + 17, 90, 14, t(pending ? "hall.skillsPending" : "hall.skills"), () => goTo(this, "SkillsScene", { uid }), 8)
      .setSelected(pending);
    const bio = this.biography(uid);
    if (bio) {
      name.setInteractive();
      name.on("pointerover", () => this.tooltip.show({ title: fullName(hero), body: bio, warning: null }, x, TOP + 32, 0, 0));
      name.on("pointerout", () => this.tooltip.hide());
    }
    STAT_KEYS.forEach((s, i) => {
      text(this, x + (i % 2) * 124, TOP + 34 + Math.floor(i / 2) * 11, `${t(`stat.${s}`)} : ${c.getStat(s)}`, { size: 8 });
    });
    this.drawCorruption(uid, x + 124, TOP + 34 + 3 * 11);
    const eqTop = TOP + 84;
    text(this, x, eqTop, t("hall.equipment"), { size: 9, color: COLORS.gold });
    text(this, SHEET_X + SHEET_W - 6, eqTop + 1, t("hall.equipmentHelp"), { size: 8, origin: 1, originY: 0, color: COLORS.dim });
    EQUIPMENT_SLOTS.forEach((slot, i) => {
      const id = c.equipment[slot];
      const y = eqTop + 14 + i * 15;
      if (!id) {
        // Emplacement vide : du texte discret, pas un bouton grisé.
        text(this, x + 4, y + 3, t("hall.emptySlot", { slot: t(`slot.${slot}`) }), { size: 8, color: COLORS.dim });
        return;
      }
      const b = new Button(this, x - 2, y, SHEET_W - 10, 14, `${t(`slot.${slot}`)} : ${db.item(id).name}`, () => {
        if (unequipToChest(db, state, uid, slot)) this.update_({});
      }, 8);
      // L'infobulle s'ouvre à droite de la fiche, sur le coffre.
      this.withTooltip(b, () => itemTooltipText(db, db.item(id)), CHEST_X - 2, y, 0, 0);
    });
  }

  private drawChest(selected: string, page: number): void {
    const { db, state } = session;
    const x = CHEST_X + 4, w = CHEST_W - 8;
    panel(this, CHEST_X, TOP, CHEST_W, COL_H);
    text(this, CHEST_X + 6, TOP + 5, t("hall.chest"), { size: 9, color: COLORS.gold });
    text(this, CHEST_X + 6, TOP + 18, t("hall.chestHelp"), { size: 8, color: COLORS.dim, wrap: w });
    const pages = Math.max(1, Math.ceil(state.hallChest.length / CHEST_PER_PAGE));
    const p = Math.min(page, pages - 1);
    state.hallChest.slice(p * CHEST_PER_PAGE, (p + 1) * CHEST_PER_PAGE).forEach((stack, i) => {
      const item = db.item(stack.itemId);
      const label = `${item.name}${stack.qty > 1 ? ` ×${stack.qty}` : ""}`;
      const y = TOP + 34 + i * 16;
      const b = new Button(this, x, y, w, 15, label, () => {
        if (item.slot) {
          const slot = defaultSlotFor(db, findHero(state, selected), item.id);
          if (slot) equipFromChest(db, state, selected, item.id, slot);
        } else {
          moveChestToRun(db, state, item.id, 1);
        }
        this.update_({});
      }, 8).oneLine();
      // À gauche du coffre, avec la comparaison pour le héros sélectionné.
      this.withTooltip(b, () => itemTooltipText(db, item, heroComparison(db, state, selected, item)), CHEST_X - 2, y, 1, 0);
    });
    if (state.hallChest.length === 0) text(this, CHEST_X + 6, TOP + 36, t("hall.chestEmpty"), { size: 8, color: COLORS.dim });
    if (pages > 1) {
      const y = TOP + COL_H - 20;
      new Button(this, x, y, 36, 14, "<", () => this.update_({ page: p - 1 }), 8).setEnabled(p > 0);
      text(this, CHEST_X + CHEST_W / 2, y + 7, `${p + 1}/${pages}`, { size: 8, origin: 0.5, color: COLORS.dim });
      new Button(this, x + w - 36, y, 36, 14, ">", () => this.update_({ page: p + 1 }), 8).setEnabled(p < pages - 1);
    }
  }

  private drawRunInventory(): void {
    const { db, state } = session;
    const used = state.runInventory.filter((s) => s !== null).length;
    const title = text(this, 8, BAG_Y, t("hall.runInventory", { used }), { size: 9, color: COLORS.gold });
    text(this, 8 + title.width + 8, BAG_Y + 1, t("hall.runInventoryHelp"), { size: 8, color: COLORS.dim });
    state.runInventory.forEach((s, i) => {
      const x = 6 + i * 78, y = BAG_Y + 14;
      if (!s) {
        // Case vide : un simple contour.
        this.add.rectangle(x, y, 76, 28, COLORS.panel).setOrigin(0).setStrokeStyle(1, COLORS.border, 0.5);
        return;
      }
      const label = `${db.item(s.itemId).name}${s.qty > 1 ? ` ×${s.qty}` : ""}`;
      const b = new Button(this, x, y, 76, 28, label, () => {
        if (moveRunToChest(state, i)) this.update_({});
      }, 8);
      this.withTooltip(b, () => itemTooltipText(db, db.item(s.itemId)), x, y - 4, 0, 1);
    });
  }

  // ─── Infobulles d'objets ────────────────────────────────────────
  private withTooltip(button: Button, content: () => ReturnType<typeof itemTooltipText>, x: number, y: number, originX: 0 | 1, originY: 0 | 1): void {
    button.onHover(() => this.tooltip.show(content(), x, y, originX, originY), () => this.tooltip.hide());
  }
}
