import { describe, expect, it } from 'vitest';
import { TEXTS } from './texts';

describe('TEXTS', () => {
  it('ne contient aucun texte vide', () => {
    for (const text of Object.values(TEXTS)) {
      expect(text.trim()).not.toBe('');
    }
  });
});
