import { create } from 'zustand';
import { clearInputs } from './input';

const BEST_KEY = 'prototype-best';

export type Status = 'menu' | 'playing' | 'dead';

interface GameState {
  status: Status;
  score: number;
  coins: number;
  best: number;
  /** Index dans MATERIALS. */
  material: number;
  /** Change à chaque partie pour réinitialiser le monde. */
  runId: number;
  deathReason: string;
  start: () => void;
  die: (reason: string) => void;
  setScore: (score: number) => void;
  addCoin: () => void;
  cycleMaterial: () => void;
}

function readBest(): number {
  const value = Number(localStorage.getItem(BEST_KEY));
  return Number.isFinite(value) ? value : 0;
}

export const useGame = create<GameState>((set, get) => ({
  status: 'menu',
  score: 0,
  coins: 0,
  best: readBest(),
  material: 0,
  runId: 0,
  deathReason: '',
  start: () => {
    clearInputs();
    set((s) => ({
      status: 'playing',
      score: 0,
      coins: 0,
      material: 0,
      runId: s.runId + 1,
      deathReason: '',
    }));
  },
  die: (reason) => {
    const { score, best } = get();
    const newBest = Math.max(score, best);
    localStorage.setItem(BEST_KEY, String(newBest));
    set({ status: 'dead', best: newBest, deathReason: reason });
  },
  setScore: (score) => set({ score }),
  addCoin: () => set((s) => ({ coins: s.coins + 1 })),
  cycleMaterial: () => set((s) => ({ material: (s.material + 1) % 3 })),
}));
