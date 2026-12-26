import { beforeEach, describe, expect, it } from 'vitest';
import { useRunStore } from './runStore';
import { useSaveStore } from './saveStore';

const run = () => useRunStore.getState();
const best = () => useSaveStore.getState().bestScore;

beforeEach(() => {
  useRunStore.setState(useRunStore.getInitialState(), true);
  useSaveStore.setState({ bestScore: 0 });
});

describe('boucle de partie', () => {
  it('garde la partie du menu, puis en crée une à chaque nouvel essai', () => {
    run().start();
    expect(run()).toMatchObject({ status: 'playing', runId: 0 });
    run().die('glass', 100, 3);
    run().start();
    expect(run()).toMatchObject({ status: 'playing', runId: 1, score: 0, deathReason: null });
  });

  it('enregistre le meilleur score et signale un record', () => {
    run().start();
    run().die('lava', 300, 5);
    expect(run()).toMatchObject({ status: 'dead', deathReason: 'lava', newRecord: true });
    expect(best()).toBe(300);
    run().start();
    run().die('fall', 200, 0);
    expect(run().newRecord).toBe(false);
    expect(best()).toBe(300);
  });

  it('met en pause et reprend seulement une partie en cours', () => {
    run().pause();
    expect(run().status).toBe('menu');
    run().start();
    useRunStore.setState({ score: 50 });
    run().pause();
    expect(run().status).toBe('paused');
    expect(best()).toBe(50);
    run().die('glass', 60, 0);
    expect(run().status).toBe('paused');
    run().resume();
    expect(run().status).toBe('playing');
    // Le record enregistré pendant la pause reste un record à la mort.
    run().die('glass', 60, 0);
    expect(run().newRecord).toBe(true);
  });
});
