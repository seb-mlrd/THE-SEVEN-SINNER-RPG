// Hall : fiches des héros et équipement, coffre, inventaire de run, ordre de l'équipe, départ.
import Phaser from "phaser";
import { EQUIPMENT_SLOTS } from "../core/Character";
import { bossForDungeon, sinForDungeon } from "../core/dungeon/encounters";
import {
  defaultSlotFor, equipFromChest, equipPreview, findHero, heroCharacter, markHallIntroSeen, moveChestToRun, moveRunToChest, swapPartyPositions, togglePartyMember, unequipToChest,
} from "../core/GameState";
import { hallVariant } from "../core/flavor";
import { t, variantCount } from "../core/i18n";
import { fullName } from "../core/names";
import { startRun } from "../core/run";
import { STAT_KEYS } from "../core/stats";
import type { ItemData } from "../core/types";
import { Dialog } from "./Dialog";
import { itemTooltipText, type ItemComparison } from "./ItemTooltip";
import { sinDefinite } from "./lore";
import { playMusic } from "./music";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, H, W, panel, text } from "./ui";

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

export class HallScene extends Phaser.Scene {
  private data_: HallData = {};
  private tooltip!: Tooltip;

  constructor() {
    super("HallScene");
  }

  create(data: HallData = {}): void {
    const { db, state } = session;
    if (state.run) { this.scene.start("MapScene", {}); return; }
    session.save(); // sauvegarde automatique au hall
    playMusic(this, "hall");
    const selected = data.selected && state.heroes.some((h) => h.uid === data.selected) ? data.selected : state.party[0];
    this.data_ = { ...data, selected };

    text(this, 8, 6, t("hall.title"), { size: 14, color: COLORS.gold });
    const ambience = hallVariant(state, variantCount("hall.ambience"));
    if (ambience > 0) text(this, 196, 10, t(`hall.ambience.${ambience}`), { size: 8, color: COLORS.dim, wrap: W - 196 - 76 });
    text(this, W - 8, 8, t("hall.gold", { gold: state.gold }), { size: 10, origin: 1, originY: 0, color: COLORS.gold });
    const sin = sinForDungeon(db, state.dungeon);
    const boss = bossForDungeon(db, state.dungeon);
    const next = boss
      ? t("hall.nextBoss", { dungeon: state.dungeon, boss: db.monster(boss).name })
      : t("hall.next", { dungeon: state.dungeon, sin: sin?.name ?? "—" });
    text(this, 8, 26, next, { size: 9, color: COLORS.text });

    this.drawRoster(selected);
    this.drawSheet(selected);
    this.drawChest(selected, data.page ?? 0);
    this.drawRunInventory();
    this.drawBiography(selected);
    this.tooltip = new Tooltip(this);

    new Button(this, W - 128, H - 30, 120, 24, t("hall.depart"), () => this.confirmDepart());
    new Button(this, 8, H - 30, 80, 24, t("hall.menu"), () => this.scene.start("BootScene"));

    if (!state.hallIntroSeen) this.showIntro();
    else if (data.report) new Dialog(this, { title: data.report.title, body: data.report.lines.join("\n\n"), buttons: [{ label: t("hall.continue"), onClick: () => {} }] });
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
          this.scene.start("MapScene", {});
        } },
        { label: t("hall.confirm.stay"), onClick: () => {} },
      ],
    });
  }

  /** Biographie du héros sélectionné, sous le sac : seuls les héros de départ de chaque classe en ont une. */
  private drawBiography(uid: string): void {
    const { db, state } = session;
    const hero = findHero(state, uid);
    const data = db.hero(hero.heroId);
    if (hero.firstName !== data.firstName || hero.lastName !== data.lastName) return;
    text(this, (96 + W - 136) / 2, 308, data.description, { size: 8, origin: 0.5, originY: 0, color: COLORS.dim, wrap: W - 136 - 96 }).setAlign("center");
  }

  private drawRoster(selected: string): void {
    const { state } = session;
    panel(this, 6, 56, 150, 200);
    text(this, 12, 60, t("hall.party"), { size: 9, color: COLORS.gold });
    state.party.forEach((uid, i) => {
      new Button(this, 10, 74 + i * 20, 142, 18, `${i + 1}. ${fullName(findHero(state, uid))}`, () => this.update_({ selected: uid }), 9)
        .setSelected(uid === selected);
    });
    const bench = state.heroes.filter((h) => !state.party.includes(h.uid));
    text(this, 12, 158, t("hall.bench"), { size: 9, color: COLORS.dim });
    bench.slice(0, 2).forEach((h, i) => {
      new Button(this, 10, 172 + i * 20, 142, 18, fullName(h), () => this.update_({ selected: h.uid }), 9).setSelected(h.uid === selected);
    });
    const idx = state.party.indexOf(selected);
    new Button(this, 10, 214, 70, 18, t("hall.forward"), () => { swapPartyPositions(state, idx, idx - 1); this.update_({}); }, 8).setEnabled(idx > 0);
    new Button(this, 82, 214, 70, 18, t("hall.backward"), () => { swapPartyPositions(state, idx, idx + 1); this.update_({}); }, 8)
      .setEnabled(idx >= 0 && idx < state.party.length - 1);
    new Button(this, 10, 234, 142, 18, t(idx >= 0 ? "hall.removeFromParty" : "hall.addToParty"), () => {
      togglePartyMember(state, selected);
      this.update_({});
    }, 8);
  }

  private drawSheet(uid: string): void {
    const { db, state } = session;
    const c = heroCharacter(db, state, uid);
    const hero = findHero(state, uid);
    const data = db.hero(hero.heroId);
    panel(this, 162, 56, 220, 200);
    text(this, 168, 60, fullName(hero), { size: 10, color: COLORS.gold });
    text(this, 168, 73, t("hall.heroTitle", { class: data.name, title: data.title }), { size: 8, color: COLORS.dim });
    STAT_KEYS.forEach((s, i) => {
      text(this, 168 + (i % 2) * 108, 86 + Math.floor(i / 2) * 11, `${t(`stat.${s}`)} : ${c.getStat(s)}`, { size: 8 });
    });
    text(this, 168, 131, t("hall.equipment"), { size: 9, color: COLORS.dim });
    EQUIPMENT_SLOTS.forEach((slot, i) => {
      const id = c.equipment[slot];
      const label = `${t(`slot.${slot}`)} : ${id ? db.item(id).name : "—"}`;
      const y = 144 + i * 15;
      const b = new Button(this, 166, y, 212, 14, label, () => {
        if (unequipToChest(db, state, uid, slot)) this.update_({});
      }, 8).setEnabled(id !== null);
      // L'infobulle s'ouvre à droite de la fiche, sur le coffre.
      if (id) this.withTooltip(b, () => itemTooltipText(db, db.item(id)), 384, y, 0, 0);
    });
  }

  private drawChest(selected: string, page: number): void {
    const { db, state } = session;
    panel(this, 388, 56, 246, 200);
    text(this, 394, 60, t("hall.chest"), { size: 9, color: COLORS.gold });
    text(this, 394, 72, t("hall.chestHelp"), { size: 8, color: COLORS.dim, wrap: 236 });
    const pages = Math.max(1, Math.ceil(state.hallChest.length / CHEST_PER_PAGE));
    const p = Math.min(page, pages - 1);
    state.hallChest.slice(p * CHEST_PER_PAGE, (p + 1) * CHEST_PER_PAGE).forEach((stack, i) => {
      const item = db.item(stack.itemId);
      const label = `${item.name}${stack.qty > 1 ? ` ×${stack.qty}` : ""}${item.slot ? ` (${t(`itemSlot.${item.slot}`)})` : ""}`;
      const b = new Button(this, 392, 94 + i * 16, 238, 15, label, () => {
        if (item.slot) {
          const slot = defaultSlotFor(db, findHero(state, selected), item.id);
          if (slot) equipFromChest(db, state, selected, item.id, slot);
        } else {
          moveChestToRun(db, state, item.id, 1);
        }
        this.update_({});
      }, 8);
      // À gauche du coffre, avec la comparaison pour le héros sélectionné.
      this.withTooltip(b, () => itemTooltipText(db, item, this.comparison(selected, item)), 386, 94 + i * 16, 1, 0);
    });
    if (state.hallChest.length === 0) text(this, 394, 96, t("hall.chestEmpty"), { size: 8, color: COLORS.dim });
    if (pages > 1) {
      new Button(this, 392, 238, 40, 14, "<", () => this.update_({ page: p - 1 }), 8).setEnabled(p > 0);
      text(this, 511, 245, `${p + 1}/${pages}`, { size: 8, origin: 0.5, color: COLORS.dim });
      new Button(this, 590, 238, 40, 14, ">", () => this.update_({ page: p + 1 }), 8).setEnabled(p < pages - 1);
    }
  }

  private drawRunInventory(): void {
    const { db, state } = session;
    text(this, 8, 262, t("hall.runInventory"), { size: 9, color: COLORS.gold });
    state.runInventory.forEach((s, i) => {
      const label = s ? `${db.item(s.itemId).name}${s.qty > 1 ? ` ×${s.qty}` : ""}` : t("inventory.empty");
      const b = new Button(this, 8 + i * 78, 276, 76, 28, label, () => {
        if (moveRunToChest(state, i)) this.update_({});
      }, 8).setEnabled(s !== null);
      if (s) this.withTooltip(b, () => itemTooltipText(db, db.item(s.itemId)), 8 + i * 78, 272, 0, 1);
    });
  }

  // ─── Infobulles d'objets ────────────────────────────────────────
  private withTooltip(button: Button, content: () => ReturnType<typeof itemTooltipText>, x: number, y: number, originX: 0 | 1, originY: 0 | 1): void {
    button.onHover(() => this.tooltip.show(content(), x, y, originX, originY), () => this.tooltip.hide());
  }

  /** Les stats avant/après viennent de core/ (equipPreview) ; ici on ne fait que les nommer. */
  private comparison(heroUid: string, item: ItemData): ItemComparison | null {
    const { db, state } = session;
    const preview = equipPreview(db, state, heroUid, item.id);
    if (!preview) return null;
    return {
      heroName: findHero(state, heroUid).firstName,
      replaced: preview.replaced ? db.item(preview.replaced).name : null,
      changes: preview.changes,
    };
  }
}
