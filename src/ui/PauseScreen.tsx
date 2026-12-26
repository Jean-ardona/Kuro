import { useRunStore } from '../state/runStore';
import { TEXTS } from './texts';

export default function PauseScreen() {
  const resume = useRunStore((s) => s.resume);

  return (
    <div className="screen">
      <h1>{TEXTS.paused}</h1>
      <button type="button" onClick={resume}>
        {TEXTS.resume}
      </button>
    </div>
  );
}
