// Boutique du hall : stock et prix calculés par core/shop ; la scène affiche et transmet les clics.
import Phaser from "phaser";
import { buyIndulgence, corruptionOf, indulgencePrice } from "../core/corruption";
import { t } from "../core/i18n";
import { buy, sell, sellPrice, shopStock, type ShopOffer } from "../core/shop";
import { heroComparison, itemTooltipText } from "./ItemTooltip";
import { playMusic } from "./music";
import { session } from "./session";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, W, goTo, panel, text } from "./ui";

interface ShopData {
  /** Héros sélectionné au hall : les infobulles comparent l'équipement avec le sien. */
  selected?: string;
  page?: number;
}

// Même grille que le hall : en-tête, deux colonnes (achat, revente), actions.
const TOP = 44;
const COL_H = 266;
const BUY_X = 6, SELL_X = 324, COL_W = 310;
const ACTIONS_Y = 320;
const ROW_H = 17, ROW_STEP = 19;
const SELL_PER_PAGE = 10;

export class ShopScene extends Phaser.Scene {
  private data_: ShopData = {};
  private tooltip!: Tooltip;

  constructor() {
    super("ShopScene");
  }

  create(data: ShopData = {}): void {
    const { state } = session;
    if (state.run) { this.scene.start("MapScene", {}); return; }
    this.data_ = data;
    playMusic(this, "hall");
    this.tooltip = new Tooltip(this);

    text(this, 8, 6, t("shop.title"), { size: 14, color: COLORS.gold });
    text(this, 8, 25, t("shop.intro"), { size: 8, color: COLORS.dim, wrap: W - 120 });
    text(this, W - 8, 9, t("hall.gold", { gold: state.gold }), { size: 10, origin: 1, originY: 0, color: COLORS.gold });

    this.drawStock();
    this.drawSellList(data.page ?? 0);

    text(this, 8, ACTIONS_Y + 8, t("shop.newStock"), { size: 8, color: COLORS.dim, wrap: W - 160 });
    new Button(this, W - 128, ACTIONS_Y, 120, 28, t("shop.back"), () => goTo(this, "HallScene", { selected: data.selected }));
  }

  private refresh(patch: ShopData = {}): void {
    session.save();
    this.scene.restart({ ...this.data_, ...patch });
  }

  /** Titre de colonne en or, aide discrète alignée à droite. */
  private columnHeader(x: number, title: string, help: string): void {
    panel(this, x, TOP, COL_W, COL_H);
    text(this, x + 6, TOP + 5, title, { size: 9, color: COLORS.gold });
    text(this, x + COL_W - 6, TOP + 6, help, { size: 8, origin: 1, originY: 0, color: COLORS.dim });
  }

  /** Ligne d'objet : nom à gauche, prix à droite (en rouge si l'or manque). */
  private row(x: number, y: number, name: string, price: number, affordable: boolean, onClick: () => void): Button {
    const w = COL_W - 8;
    const b = new Button(this, x + 4, y, w, ROW_H, "", onClick, 8).setEnabled(affordable);
    text(this, x + 10, y + 4, name, { size: 8, color: affordable ? COLORS.text : COLORS.dim });
    text(this, x + w - 2, y + 4, t("shop.price", { price }), { size: 8, origin: 1, originY: 0, color: affordable ? COLORS.gold : COLORS.blood });
    return b;
  }

  private drawStock(): void {
    const { db, state } = session;
    this.columnHeader(BUY_X, t("shop.buy"), t("shop.buyHelp"));
    const stock = shopStock(db, state);
    const groups: [string, ShopOffer[]][] = [
      [t("shop.always"), stock.filter((o) => o.kind === "consumable")],
      [t("shop.arrivals"), stock.filter((o) => o.kind === "equipment")],
    ];
    let y = TOP + 22;
    for (const [label, offers] of groups) {
      text(this, BUY_X + 6, y, label, { size: 8, color: COLORS.dim });
      y += 12;
      for (const offer of offers) {
        const item = db.item(offer.itemId);
        if (offer.soldOut) {
          // Déjà acheté : du texte discret, pas un bouton grisé.
          text(this, BUY_X + 10, y + 4, t("shop.soldOut", { item: item.name }), { size: 8, color: COLORS.dim });
        } else {
          const b = this.row(BUY_X, y, item.name, offer.price, state.gold >= offer.price, () => {
            if (buy(db, state, offer.itemId).ok) this.refresh();
          });
          this.withTooltip(b, offer.itemId, SELL_X - 2, y);
        }
        y += ROW_STEP;
      }
      y += 8;
    }
    this.drawIndulgences(y);
  }

  /** Indulgences : une ligne par héros corrompu (les plus corrompus d'abord), autant que la colonne en contient. */
  private drawIndulgences(top: number): void {
    const { db, state } = session;
    const { amount } = db.rules.corruption.indulgence;
    text(this, BUY_X + 6, top, t("shop.indulgences"), { size: 8, color: COLORS.dim });
    text(this, BUY_X + COL_W - 6, top, t("shop.indulgenceHelp", { amount }), { size: 8, origin: 1, originY: 0, color: COLORS.dim });
    const room = Math.max(0, Math.floor((TOP + COL_H - top - 14) / ROW_STEP));
    const corrupted = state.heroes
      .filter((h) => corruptionOf(state, h.uid) > 0)
      .sort((a, b) => corruptionOf(state, b.uid) - corruptionOf(state, a.uid))
      .slice(0, room);
    if (corrupted.length === 0) {
      text(this, BUY_X + 10, top + 14, t("shop.noIndulgence"), { size: 8, color: COLORS.dim });
      return;
    }
    const price = indulgencePrice(db, state);
    corrupted.forEach((hero, i) => {
      const label = t("shop.indulgenceRow", { name: hero.firstName, corruption: corruptionOf(state, hero.uid) });
      this.row(BUY_X, top + 12 + i * ROW_STEP, label, price, state.gold >= price, () => {
        if (buyIndulgence(db, state, hero.uid)) this.refresh();
      });
    });
  }

  private drawSellList(page: number): void {
    const { db, state } = session;
    this.columnHeader(SELL_X, t("shop.sell"), t("shop.sellHelp", { percent: Math.round(db.rules.shop.sellRatio * 100) }));
    const sellable = state.hallChest.filter((s) => sellPrice(db, s.itemId) !== null);
    const pages = Math.max(1, Math.ceil(sellable.length / SELL_PER_PAGE));
    const p = Math.min(page, pages - 1);
    sellable.slice(p * SELL_PER_PAGE, (p + 1) * SELL_PER_PAGE).forEach((stack, i) => {
      const item = db.item(stack.itemId);
      const y = TOP + 22 + i * ROW_STEP;
      const b = this.row(SELL_X, y, `${item.name}${stack.qty > 1 ? ` ×${stack.qty}` : ""}`, sellPrice(db, item.id)!, true, () => {
        if (sell(db, state, item.id)) this.refresh();
      });
      this.withTooltip(b, item.id, SELL_X - 2, y, 1);
    });
    if (sellable.length === 0) text(this, SELL_X + 6, TOP + 24, t("shop.nothingToSell"), { size: 8, color: COLORS.dim });
    if (pages > 1) {
      const y = TOP + COL_H - 20;
      new Button(this, SELL_X + 4, y, 36, 14, "<", () => this.refresh({ page: p - 1 }), 8).setEnabled(p > 0);
      text(this, SELL_X + COL_W / 2, y + 7, `${p + 1}/${pages}`, { size: 8, origin: 0.5, color: COLORS.dim });
      new Button(this, SELL_X + COL_W - 40, y, 36, 14, ">", () => this.refresh({ page: p + 1 }), 8).setEnabled(p < pages - 1);
    }
  }

  /** Infobulle de l'objet, avec la comparaison pour le héros sélectionné au hall s'il peut l'équiper. */
  private withTooltip(button: Button, itemId: string, x: number, y: number, originX: 0 | 1 = 0): void {
    const { db, state } = session;
    const item = db.item(itemId);
    const compare = this.data_.selected ? heroComparison(db, state, this.data_.selected, item) : null;
    button.onHover(() => this.tooltip.show(itemTooltipText(db, item, compare), x, y, originX, 0), () => this.tooltip.hide());
  }
}
