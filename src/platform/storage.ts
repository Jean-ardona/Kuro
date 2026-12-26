/** Sauvegarde locale. `localStorage` pour l'instant, Capacitor Preferences plus tard. */

export interface SaveData {
  bestScore: number;
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

const KEY = 'kuro.save';
const defaults = (): SaveData => ({ bestScore: 0 });

/** Une sauvegarde absente, illisible ou interdite donne les valeurs par défaut. */
export function loadSave(store?: KeyValueStore): SaveData {
  try {
    const data: unknown = JSON.parse((store ?? localStorage).getItem(KEY) ?? 'null');
    const best = (data as Partial<SaveData> | null)?.bestScore;
    if (typeof best === 'number' && Number.isFinite(best) && best >= 0) {
      return { bestScore: Math.floor(best) };
    }
  } catch {
    // Valeurs par défaut.
  }
  return defaults();
}

export function writeSave(data: SaveData, store?: KeyValueStore): void {
  try {
    (store ?? localStorage).setItem(KEY, JSON.stringify(data));
  } catch {
    // Stockage plein ou interdit : la partie continue sans sauvegarde.
  }
}
