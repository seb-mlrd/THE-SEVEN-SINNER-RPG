// Compétences d'un héros, au hall : niveau et expérience, compétences actives (4 au plus), choix d'amélioration en attente.
// Les règles sont dans core/progression ; la scène affiche et transmet les clics.
import Phaser from "phaser";
import { findHero } from "../core/GameState";
import { t } from "../core/i18n";
import { fullName } from "../core/names";
import { activeSkills, chooseUpgrade, heroLevel, knownSkills, toggleActiveSkill, upgradeOffers, xpProgress } from "../core/progression";
import type { StatKey } from "../core/types";
import { playMusic } from "./music";
import { session } from "./session";
import { skillInfoText } from "./skillInfo";
import { Tooltip } from "./Tooltip";
import { Button, COLORS, W, goTo, panel, text } from "./ui";

interface SkillsData {
  uid: string;
}

// Même grille que le hall et la boutique : en-tête, deux colonnes, actions.
const TOP = 44;
const COL_H = 266;
const LEFT_X = 6, RIGHT_X = 324, COL_W = 310;
const ACTIONS_Y = 320;
const ROW_H = 22, ROW_STEP = 26;

export class SkillsScene extends Phaser.Scene {
  private uid = "";
  private tooltip!: Tooltip;

  constructor() {
    super("SkillsScene");
  }

  create(data: SkillsData): void {
    const { db, state } = session;
    if (state.run) { this.scene.start("MapScene", {}); return; }
    this.uid = data.uid;
    this.tooltip = new Tooltip(this);
    playMusic(this, "hall");
    const hero = findHero(state, this.uid);
    const heroData = db.hero(hero.heroId);
    const { xp, next } = xpProgress(db, hero);

    text(this, 8, 6, fullName(hero), { size: 14, color: COLORS.gold });
    const xpText = next === null ? t("skills.maxLevel") : t("skills.xp", { xp, next });
    text(this, 8, 25, `${t("skills.level", { level: heroLevel(db, hero) })} — ${xpText}`, { size: 9, color: COLORS.text });
    const growth = (Object.entries(heroData.growth) as [StatKey, number][]).map(([stat, v]) => `+${v} ${t(`stat.${stat}`)}`).join(", ");
    text(this, W - 8, 9, t("skills.growth", { growth }), { size: 8, origin: 1, originY: 0, color: COLORS.dim, wrap: 300 }).setAlign("right");

    this.drawKnown();
    this.drawOffers();

    const heroes = state.heroes.map((h) => h.uid);
    const i = heroes.indexOf(this.uid);
    const go = (d: number) => this.scene.restart({ uid: heroes[(i + d + heroes.length) % heroes.length] });
    new Button(this, 8, ACTIONS_Y, 60, 28, "<", () => go(-1)).setEnabled(heroes.length > 1);
    new Button(this, 72, ACTIONS_Y, 60, 28, ">", () => go(1)).setEnabled(heroes.length > 1);
    new Button(this, W - 128, ACTIONS_Y, 120, 28, t("skills.back"), () => goTo(this, "HallScene", { selected: this.uid }));
  }

  private column(x: number, title: string, help: string): void {
    panel(this, x, TOP, COL_W, COL_H);
    text(this, x + 6, TOP + 5, title, { size: 9, color: COLORS.gold });
    text(this, x + COL_W - 6, TOP + 6, help, { size: 8, origin: 1, originY: 0, color: COLORS.dim });
  }

  private refresh(): void {
    session.save();
    this.scene.restart({ uid: this.uid });
  }

  /** Compétences connues : surlignées si actives ; un clic les active ou les retire. */
  private drawKnown(): void {
    const { db, state } = session;
    const hero = findHero(state, this.uid);
    const max = db.rules.progression.maxActiveSkills;
    const active = activeSkills(db, hero);
    this.column(LEFT_X, t("skills.known", { active: active.length, max }), t("skills.knownHelp"));
    knownSkills(db, hero).forEach((id, i) => {
      const skill = db.skill(id);
      const y = TOP + 22 + i * ROW_STEP;
      const on = active.includes(id);
      const label = `${skill.name}${on ? "" : ` — ${t("skills.inactive")}`}`;
      new Button(this, LEFT_X + 4, y, COL_W - 8, ROW_H, label, () => { if (toggleActiveSkill(db, state, this.uid, id)) this.refresh(); }, 9)
        .setSelected(on)
        .onHover(() => this.tooltip.show(skillInfoText(db, skill), RIGHT_X - 2, y, 0, 0), () => this.tooltip.hide());
    });
  }

  /** Amélioration à choisir pour un niveau gagné, s'il y en a une en attente. */
  private drawOffers(): void {
    const { db, state } = session;
    const hero = findHero(state, this.uid);
    const pending = hero.pendingUpgrades ?? 0;
    const offers = upgradeOffers(db, state, this.uid);
    this.column(RIGHT_X, t("skills.upgrades"), pending > 0 ? t("skills.pending", { count: pending }) : "");
    if (offers.length === 0) {
      text(this, RIGHT_X + 6, TOP + 24, t(pending > 0 ? "skills.poolEmpty" : "skills.noUpgrade"), { size: 8, color: COLORS.dim, wrap: COL_W - 12 });
      return;
    }
    // Les choix commencent sous l'explication, quelle que soit sa hauteur, avec une marge.
    const help = text(this, RIGHT_X + 6, TOP + 22, t("skills.choose"), { size: 8, color: COLORS.dim, wrap: COL_W - 12 });
    const first = help.y + help.height + 10;
    offers.forEach((offer, i) => {
      const skill = db.skill(offer.skill);
      const y = first + i * (ROW_STEP + 12);
      const note = offer.replaces ? t("skills.replaces", { skill: db.skill(offer.replaces).name }) : t("skills.newSkill");
      new Button(this, RIGHT_X + 4, y, COL_W - 8, ROW_H + 8, `${skill.name}\n${note}`, () => { if (chooseUpgrade(db, state, this.uid, offer.skill)) this.refresh(); }, 9)
        .onHover(() => this.tooltip.show(skillInfoText(db, skill, note), RIGHT_X - 2, y, 1, 0), () => this.tooltip.hide());
    });
  }
}
