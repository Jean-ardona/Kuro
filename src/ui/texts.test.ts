import { describe, expect, it } from 'vitest';
import { DEATH_MESSAGES, MATERIAL_NAMES, TEXTS } from './texts';

describe('textes', () => {
  it('ne contient aucun texte vide', () => {
    const all = [TEXTS, MATERIAL_NAMES, DEATH_MESSAGES].flatMap((group) => Object.values(group));
    for (const text of all) expect(text.trim()).not.toBe('');
  });

  it('indique la matière qui aurait passé', () => {
    expect(DEATH_MESSAGES.glass).toBe(
      'Le Bois ne casse pas le verre. Passe en Pierre ou en Métal.',
    );
    expect(DEATH_MESSAGES.electric).toContain('Passe en Pierre ou en Bois.');
    expect(DEATH_MESSAGES.highBarrier).toContain('Saute en Bois ou en Métal');
    expect(DEATH_MESSAGES.water).toContain('Bois');
    expect(DEATH_MESSAGES.lava).toContain('Métal');
  });
});
