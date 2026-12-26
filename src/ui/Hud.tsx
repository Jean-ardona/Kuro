import { BALL_LOOK } from '../game/config';
import { nextMaterial } from '../game/rules';
import { useRunStore } from '../state/runStore';
import { MATERIAL_NAMES, TEXTS } from './texts';

/** Score et pièces en haut, matière en bas. Le milieu de l'écran reste libre. */
export default function Hud() {
  const score = useRunStore((s) => s.score);
  const coins = useRunStore((s) => s.coins);
  const material = useRunStore((s) => s.material);
  const next = nextMaterial(material);

  return (
    <div className="hud">
      <div className="hud-top">
        <span className="hud-score">
          {score} {TEXTS.meters}
        </span>
        <span className="hud-coins" aria-label={TEXTS.coins}>
          <span className="coin-icon" />
          {coins}
        </span>
      </div>
      <div className="hud-material">
        <span className="pill" style={{ background: BALL_LOOK[material].color }}>
          {MATERIAL_NAMES[material]}
        </span>
        <span className="hud-next">
          <span className="dot" style={{ background: BALL_LOOK[next].color }} />
          {TEXTS.next} : {MATERIAL_NAMES[next]}
        </span>
      </div>
    </div>
  );
}
