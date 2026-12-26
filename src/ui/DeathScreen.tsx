import { useRunStore } from '../state/runStore';
import { useSaveStore } from '../state/saveStore';
import { DEATH_MESSAGES, TEXTS } from './texts';

export default function DeathScreen() {
  const reason = useRunStore((s) => s.deathReason);
  const score = useRunStore((s) => s.score);
  const coins = useRunStore((s) => s.coins);
  const newRecord = useRunStore((s) => s.newRecord);
  const start = useRunStore((s) => s.start);
  const best = useSaveStore((s) => s.bestScore);

  return (
    <div className="screen">
      {reason && <p className="reason">{DEATH_MESSAGES[reason]}</p>}
      <p className="final-score">
        {score} {TEXTS.meters}
      </p>
      <p className="best">
        {newRecord ? TEXTS.newRecord : `${TEXTS.best} : ${best} ${TEXTS.meters}`}
      </p>
      <p className="hint">
        {TEXTS.coins} : {coins}
      </p>
      <button type="button" onClick={start}>
        {TEXTS.replay}
      </button>
    </div>
  );
}
