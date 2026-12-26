import { describe, expect, it } from 'vitest';
import { createControls } from './controls';

class FakeButton extends EventTarget {
  closest = (selector: string) => (selector === 'button' ? this : null);
}

/** Événement avec les champs du navigateur que Node ne fournit pas. */
function fire(target: EventTarget, type: string, fields: Record<string, unknown>): Event {
  const event = new Event(type, { cancelable: true });
  for (const [key, value] of Object.entries(fields)) {
    Object.defineProperty(event, key, { value });
  }
  target.dispatchEvent(event);
  return event;
}

const pointer = (
  target: EventTarget,
  type: 'down' | 'move' | 'up' | 'cancel',
  x: number,
  y: number,
  time: number,
  pointerId = 1,
  button = 0,
) =>
  fire(target, `pointer${type}`, {
    clientX: x,
    clientY: y,
    timeStamp: time,
    pointerId,
    button,
  });

const setup = (target: EventTarget = new EventTarget()) => ({
  target,
  controls: createControls(target),
});

describe('createControls', () => {
  it('émet un glissement avant que le doigt se lève, une seule fois', () => {
    const { target, controls } = setup();
    pointer(target, 'down', 0, 0, 0);
    pointer(target, 'move', 30, 0, 20);
    expect(controls.actions).toEqual(['right']);
    pointer(target, 'move', 80, 0, 40);
    pointer(target, 'up', 80, 0, 60);
    expect(controls.actions).toEqual(['right']);
  });

  it('émet un tap au lever du doigt', () => {
    const { target, controls } = setup();
    pointer(target, 'down', 0, 0, 0);
    pointer(target, 'move', 3, 3, 20);
    expect(controls.actions).toEqual([]);
    pointer(target, 'up', 3, 3, 90);
    expect(controls.actions).toEqual(['switch']);
  });

  it('reconnaît un glissement très rapide, sans événement de mouvement', () => {
    const { target, controls } = setup();
    pointer(target, 'down', 0, 0, 0);
    pointer(target, 'up', 0, -60, 30);
    expect(controls.actions).toEqual(['jump']);
  });

  it('suit deux doigts à la fois', () => {
    const { target, controls } = setup();
    pointer(target, 'down', 0, 0, 0, 1);
    pointer(target, 'down', 200, 0, 10, 2);
    pointer(target, 'up', 200, 0, 60, 2);
    pointer(target, 'move', -30, 0, 70, 1);
    expect(controls.actions).toEqual(['switch', 'left']);
  });

  it('ignore un geste annulé et le clic droit', () => {
    const { target, controls } = setup();
    pointer(target, 'down', 0, 0, 0);
    pointer(target, 'cancel', 0, 0, 20);
    pointer(target, 'up', 0, 0, 30);
    pointer(target, 'down', 0, 0, 40, 1, 2);
    pointer(target, 'up', 0, 0, 60, 1, 2);
    expect(controls.actions).toEqual([]);
  });

  it('ignore les gestes et les touches sur un bouton', () => {
    const { target, controls } = setup(new FakeButton());
    pointer(target, 'down', 0, 0, 0);
    pointer(target, 'up', 0, 0, 30);
    const key = fire(target, 'keydown', { code: 'Space', repeat: false });
    expect(controls.actions).toEqual([]);
    expect(key.defaultPrevented).toBe(false);
  });

  it('lit le clavier, sans répétition', () => {
    const { target, controls } = setup();
    for (const code of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'ArrowDown', 'KeyP']) {
      fire(target, 'keydown', { code, repeat: false });
    }
    const repeated = fire(target, 'keydown', { code: 'ArrowUp', repeat: true });
    expect(controls.actions).toEqual(['left', 'right', 'jump', 'switch', 'card']);
    expect(repeated.defaultPrevented).toBe(true);
  });

  it('vide la file et retire les écouteurs', () => {
    const { target, controls } = setup();
    fire(target, 'keydown', { code: 'Space', repeat: false });
    controls.clear();
    expect(controls.actions).toEqual([]);
    controls.dispose();
    fire(target, 'keydown', { code: 'Space', repeat: false });
    expect(controls.actions).toEqual([]);
  });
});
