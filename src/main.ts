import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { PrologueScene } from "./scenes/PrologueScene";
import { HallScene } from "./scenes/HallScene";
import { MapScene } from "./scenes/MapScene";
import { CombatScene } from "./scenes/CombatScene";
import { RoomScene } from "./scenes/RoomScene";
import { ShopScene } from "./scenes/ShopScene";
import { SkillsScene } from "./scenes/SkillsScene";
import { BestiaryScene } from "./scenes/BestiaryScene";
import { WorldMapScene } from "./scenes/WorldMapScene";
import { TemptationScene } from "./scenes/TemptationScene";

const WIDTH = 640;
const HEIGHT = 360;

/** Plus grand facteur d'agrandissement entier qui tient dans la fenêtre. */
function integerZoom(): number {
  return Math.max(1, Math.floor(Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT)));
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "app",
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: "#0b0a0c",
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    zoom: integerZoom(),
  },
  scene: [BootScene, PrologueScene, HallScene, ShopScene, SkillsScene, BestiaryScene, WorldMapScene, MapScene, CombatScene, RoomScene, TemptationScene],
});

window.addEventListener("resize", () => game.scale.setZoom(integerZoom()));
