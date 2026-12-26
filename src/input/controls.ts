/** Écoute le tactile, la souris et le clavier, et remplit une file d'actions. */

import type { Action } from '../game/types';
import { classify } from './gestures';
import type { Point } from './gestures';

export interface Controls {
  /** Actions pas encore jouées. La boucle de jeu les lit puis appelle `clear`. */
  readonly actions: readonly Action[];
  clear(): void;
  /** Retire les écouteurs. */
  dispose(): void;
}

interface Gesture extends Point {
  time: number;
  /** Le glissement a déjà donné son action. */
  done: boolean;
}

const KEYS: Readonly<Record<string, Action>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'jump',
  ArrowDown: 'card',
  Space: 'switch',
};

const isOnButton = (event: Event) =>
  Boolean((event.target as Partial<Element> | null)?.closest?.('button'));

export function createControls(target: EventTarget): Controls {
  const actions: Action[] = [];
  /** Un geste par doigt : un second pouce peut taper pendant que le premier est posé. */
  const gestures = new Map<number, Gesture>();
  const listeners = new AbortController();

  function listen<E extends Event>(type: string, handler: (event: E) => void): void {
    target.addEventListener(type, handler as EventListener, { signal: listeners.signal });
  }

  const classifyEvent = (gesture: Gesture, e: PointerEvent) =>
    classify(gesture, { x: e.clientX, y: e.clientY }, e.timeStamp - gesture.time);

  listen<PointerEvent>('pointerdown', (e) => {
    // `button` vaut 0 pour un doigt et pour le clic gauche.
    if (e.button !== 0 || isOnButton(e)) return;
    gestures.set(e.pointerId, { x: e.clientX, y: e.clientY, time: e.timeStamp, done: false });
  });

  // Le glissement part pendant le mouvement, sans attendre que le doigt se lève.
  listen<PointerEvent>('pointermove', (e) => {
    const gesture = gestures.get(e.pointerId);
    if (!gesture || gesture.done) return;
    const action = classifyEvent(gesture, e);
    if (action === null || action === 'switch') return;
    gesture.done = true;
    actions.push(action);
  });

  listen<PointerEvent>('pointerup', (e) => {
    const gesture = gestures.get(e.pointerId);
    if (!gesture) return;
    gestures.delete(e.pointerId);
    if (gesture.done) return;
    const action = classifyEvent(gesture, e);
    if (action) actions.push(action);
  });

  // Geste interrompu par le système : ce n'est pas un tap.
  listen<PointerEvent>('pointercancel', (e) => gestures.delete(e.pointerId));

  listen<KeyboardEvent>('keydown', (e) => {
    const action = KEYS[e.code];
    // Sur un bouton, Espace et les flèches gardent leur rôle habituel.
    if (!action || isOnButton(e)) return;
    e.preventDefault();
    if (!e.repeat) actions.push(action);
  });

  return {
    actions,
    clear() {
      actions.length = 0;
    },
    dispose() {
      listeners.abort();
      gestures.clear();
      actions.length = 0;
    },
  };
}
