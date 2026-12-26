/** Reconnaissance des gestes, sans écoute d'événements. */

import { SWIPE_MIN_DISTANCE, TAP_MAX_DISTANCE, TAP_MAX_MS } from '../game/config';
import type { Action } from '../game/types';

export interface Point {
  x: number;
  y: number;
}

/**
 * Geste parti de `start`, arrivé en `current` après `elapsedMs`.
 * Un glissement est reconnu doigt encore posé. Un tap (`switch`) n'est valable que
 * si le doigt vient de se lever.
 */
export function classify(start: Point, current: Point, elapsedMs: number): Action | null {
  const dx = current.x - start.x;
  const dy = current.y - start.y;
  const distance = Math.hypot(dx, dy);

  if (distance >= SWIPE_MIN_DISTANCE) {
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'jump' : 'card';
  }
  return distance < TAP_MAX_DISTANCE && elapsedMs < TAP_MAX_MS ? 'switch' : null;
}
