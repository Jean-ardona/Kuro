import { describe, expect, it } from 'vitest';
import { loadSave, writeSave } from './storage';

function memory(initial: string | null = null) {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
}

describe('sauvegarde', () => {
  it('relit ce qui a été écrit', () => {
    const store = memory();
    writeSave({ bestScore: 1234 }, store);
    expect(loadSave(store)).toEqual({ bestScore: 1234 });
  });

  it('repart de zéro si la sauvegarde est absente ou illisible', () => {
    for (const raw of [null, '{', '12', 'null', '{"bestScore":"9"}', '{"bestScore":-5}']) {
      expect(loadSave(memory(raw))).toEqual({ bestScore: 0 });
    }
  });

  it('ne plante pas si le stockage est interdit', () => {
    const broken = {
      getItem: (): string => {
        throw new Error('interdit');
      },
      setItem: () => {
        throw new Error('plein');
      },
    };
    expect(loadSave(broken)).toEqual({ bestScore: 0 });
    expect(() => writeSave({ bestScore: 1 }, broken)).not.toThrow();
  });
});
