/** Ce que l'interface sait de la partie en cours. La boucle de jeu le met à jour. */

import { create } from 'zustand';
import { START_MATERIAL } from '../game/config';
import type { DeathReason, Material } from '../game/types';
import { useSaveStore } from './saveStore';

export type Status = 'menu' | 'playing' | 'paused' | 'dead';

interface RunState {
  status: Status;
  /** Change à chaque nouvelle partie : la boucle repart alors de zéro. */
  runId: number;
  score: number;
  coins: number;
  material: Material;
  deathReason: DeathReason | null;
  newRecord: boolean;
  /** Meilleur score au début de la partie. */
  bestAtStart: number;
  start(): void;
  pause(): void;
  resume(): void;
  die(reason: DeathReason, score: number, coins: number): void;
}

export const useRunStore = create<RunState>()((set, get) => ({
  status: 'menu',
  runId: 0,
  score: 0,
  coins: 0,
  material: START_MATERIAL,
  deathReason: null,
  newRecord: false,
  bestAtStart: 0,
  start() {
    const { status, runId } = get();
    if (status === 'playing' || status === 'paused') return;
    set({
      status: 'playing',
      // Depuis le menu, la partie déjà affichée en fond est encore neuve.
      runId: status === 'menu' ? runId : runId + 1,
      score: 0,
      coins: 0,
      material: START_MATERIAL,
      deathReason: null,
      newRecord: false,
      bestAtStart: useSaveStore.getState().bestScore,
    });
  },
  pause() {
    if (get().status !== 'playing') return;
    set({ status: 'paused' });
    // Le système peut fermer l'application en arrière-plan : on garde le record.
    useSaveStore.getState().recordScore(get().score);
  },
  resume() {
    if (get().status === 'paused') set({ status: 'playing' });
  },
  die(reason, score, coins) {
    if (get().status !== 'playing') return;
    set({ status: 'dead', deathReason: reason, score, coins, newRecord: score > get().bestAtStart });
    useSaveStore.getState().recordScore(score);
  },
}));
