export type Action = 'left' | 'right' | 'jump' | 'switch' | 'card';

const SWIPE_DISTANCE = 30;
const TAP_MAX_MS = 350;

const queue: Action[] = [];

export function consumeInputs(): Action[] {
  return queue.splice(0);
}

export function clearInputs() {
  queue.length = 0;
}

/**
 * Tactile et souris : glisser = direction, taper = changer de matière.
 * Clavier : flèches gauche/droite, flèche haut pour sauter, Espace pour changer de matière.
 * Retourne une fonction de nettoyage.
 */
export function bindInputs(): () => void {
  let active = false;
  let fired = false;
  let startX = 0;
  let startY = 0;
  let startTime = 0;

  const onDown = (e: PointerEvent) => {
    if (e.target instanceof Element && e.target.closest('button')) return;
    active = true;
    fired = false;
    startX = e.clientX;
    startY = e.clientY;
    startTime = performance.now();
  };

  // Le swipe se déclenche pendant le mouvement, sans attendre que le doigt se lève.
  const onMove = (e: PointerEvent) => {
    if (!active || fired) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.hypot(dx, dy) < SWIPE_DISTANCE) return;
    fired = true;
    if (Math.abs(dx) > Math.abs(dy)) queue.push(dx < 0 ? 'left' : 'right');
    else queue.push(dy < 0 ? 'jump' : 'card');
  };

  const onUp = () => {
    if (!active) return;
    active = false;
    if (!fired && performance.now() - startTime < TAP_MAX_MS) queue.push('switch');
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const map: Record<string, Action> = {
      ArrowLeft: 'left',
      KeyA: 'left',
      KeyQ: 'left',
      ArrowRight: 'right',
      KeyD: 'right',
      ArrowUp: 'jump',
      KeyW: 'jump',
      KeyZ: 'jump',
      ArrowDown: 'card',
      KeyS: 'card',
      Space: 'switch',
    };
    const action = map[e.code];
    if (action) {
      e.preventDefault();
      queue.push(action);
    }
  };

  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', onKey);
  return () => {
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKey);
  };
}
