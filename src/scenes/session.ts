// État partagé par les scènes : la base de données, la partie en cours et la sauvegarde.
import { getDb } from "../core/db";
import { newGame, type GameState } from "../core/GameState";
import { SaveManager } from "../core/SaveManager";

const db = getDb();
const saves = new SaveManager(window.localStorage);
let state: GameState | null = null;

export const session = {
  db,
  saves,

  get state(): GameState {
    if (!state) throw new Error("Aucune partie en cours");
    return state;
  },

  hasSave(): boolean {
    return saves.hasSave(db);
  },

  /** Nouvelle partie ; la seed vient de l'horloge (hors de core/, qui reste déterministe). */
  startNew(): GameState {
    state = newGame(db, Date.now() & 0xffffffff);
    saves.save(state);
    return state;
  },

  continueSaved(): GameState | null {
    state = saves.load(db);
    return state;
  },

  save(): void {
    if (state) saves.save(state);
  },
};
