// Écran titre : nouvelle partie ou reprise de la sauvegarde.
import Phaser from "phaser";
import { t } from "../core/i18n";
import { session } from "./session";
import { preloadBackgrounds } from "./backgrounds";
import { preloadMusic, playMusic } from "./music";
import { preloadSfx } from "./sfx";
import { createSpriteAnimations, preloadSprites } from "./sprites";
import { Button, COLORS, W, text } from "./ui";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload(): void {
    preloadSprites(this);
    preloadBackgrounds(this);
    preloadMusic(this);
    preloadSfx(this);
  }

  create(): void {
    createSpriteAnimations(this);
    playMusic(this, "hall");
    text(this, W / 2, 110, t("title.name"), { size: 24, origin: 0.5, color: COLORS.gold });
    text(this, W / 2, 140, t("title.subtitle"), { size: 9, origin: 0.5, color: COLORS.dim });
    const hasSave = session.hasSave();
    new Button(this, W / 2 - 70, 190, 140, 26, t("title.continue"), () => this.continueGame()).setEnabled(hasSave);
    new Button(this, W / 2 - 70, 224, 140, 26, t("title.newGame"), () => {
      session.startNew();
      this.scene.start("PrologueScene");
    });
  }

  private continueGame(): void {
    const state = session.continueSaved();
    if (!state) return;
    this.scene.start(state.run ? "MapScene" : "HallScene", {});
  }
}
