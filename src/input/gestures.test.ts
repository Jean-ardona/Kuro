import { describe, expect, it } from 'vitest';
import { classify } from './gestures';

const origin = { x: 100, y: 100 };
const move = (dx: number, dy: number, ms = 100) =>
  classify(origin, { x: origin.x + dx, y: origin.y + dy }, ms);

describe('classify', () => {
  it('reconnaît les glissements dans les 4 directions', () => {
    expect(move(-40, 5)).toBe('left');
    expect(move(40, -5)).toBe('right');
    expect(move(5, -40)).toBe('jump');
    expect(move(-5, 40)).toBe('card');
  });

  it('déclenche un glissement à partir de 25 px, même lent', () => {
    expect(move(24, 0)).toBeNull();
    expect(move(25, 0)).toBe('right');
    expect(move(0, -25, 900)).toBe('jump');
  });

  it('reconnaît un tap : moins de 250 ms et de 15 px', () => {
    expect(move(0, 0)).toBe('switch');
    expect(move(10, 10, 249)).toBe('switch');
    expect(move(0, 0, 250)).toBeNull();
    expect(move(15, 0)).toBeNull();
  });
});
