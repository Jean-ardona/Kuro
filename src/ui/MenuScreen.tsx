import { BALL_LOOK } from '../game/config';
import { MATERIALS } from '../game/rules';
import { useRunStore } from '../state/runStore';
import { useSaveStore } from '../state/saveStore';
import { MATERIAL_NAMES, TEXTS, weaknesses } from './texts';

export default function MenuScreen() {
  const best = useSaveStore((s) => s.bestScore);
  const start = useRunStore((s) => s.start);

  return (
    <div className="screen">
      <h1>{TEXTS.title}</h1>
      <ul className="rules">
        {MATERIALS.map((material) => (
          <li key={material}>
            <span className="dot" style={{ background: BALL_LOOK[material].color }} />
            <strong>{MATERIAL_NAMES[material]}</strong> {TEXTS.fears} {weaknesses(material)}
          </li>
        ))}
      </ul>
      <p className="hint">{TEXTS.controls}</p>
      <p className="best">
        {TEXTS.best} : {best} {TEXTS.meters}
      </p>
      <button type="button" onClick={start}>
        {TEXTS.play}
      </button>
    </div>
  );
}
