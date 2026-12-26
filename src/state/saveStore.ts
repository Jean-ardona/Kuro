/** Progression gardée sur l'appareil. */

import { create } from 'zustand';
import { loadSave, writeSave } from '../platform/storage';

interface SaveState {
  bestScore: number;
  /** Enregistre le score s'il bat le meilleur. */
  recordScore(score: number): void;
}

export const useSaveStore = create<SaveState>()((set, get) => ({
  ...loadSave(),
  recordScore(score) {
    if (score <= get().bestScore) return;
    set({ bestScore: score });
    writeSave({ bestScore: score });
  },
}));
