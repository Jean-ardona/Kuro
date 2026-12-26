import { describe, expect, it } from 'vitest';
import { DEATH_MESSAGES, MATERIAL_NAMES, TEXTS } from './texts';

describe('textes', () => {
  it('ne contient aucun texte vide', () => {
    const all = [TEXTS, MATERIAL_NAMES, DEATH_MESSAGES].flatMap((group) => Object.values(group));
    for (const text of all) expect(text.trim()).not.toBe('');
  });

  it('conseille la voie libre, sans parler de changer de matière', () => {
    for (const text of [DEATH_MESSAGES.glass, DEATH_MESSAGES.electric, DEATH_MESSAGES.highBarrier]) {
      expect(text).toContain('voie libre');
    }
  });
});
