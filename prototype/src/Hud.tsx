import { MATERIALS, MATERIAL_INFO } from './config';
import { useGame } from './store';

export function Hud() {
  const { status, score, coins, best, material, deathReason, start } = useGame();
  const current = MATERIALS[material];
  const next = MATERIALS[(material + 1) % MATERIALS.length];

  return (
    <div className="hud">
      {status === 'playing' && (
        <>
          <div className="top">
            <div className="score">{score}</div>
            <div className="coins">
              <span className="coin-icon" /> {coins}
            </div>
          </div>
          <div className="material">
            <div className={`pill ${current}`}>{MATERIAL_INFO[current].label}</div>
            <div className="next">Suivant : {MATERIAL_INFO[next].label}</div>
          </div>
        </>
      )}

      {status === 'menu' && (
        <div className="screen">
          <h1>Prototype</h1>
          <ul className="rules">
            <li><b>Glisse ← →</b> changer de voie</li>
            <li><b>Glisse ↑</b> sauter</li>
            <li><b>Tape</b> changer de matière</li>
          </ul>
          <ul className="rules">
            <li><span className="dot stone" /> La <b>Pierre</b> casse le verre</li>
            <li><span className="dot wood" /> Le <b>Bois</b> flotte sur l'eau</li>
            <li><span className="dot metal" /> Le <b>Métal</b> traverse la lave</li>
            <li>⚡ Le Métal grille dans l'électricité</li>
          </ul>
          <button onClick={start}>Jouer</button>
          <p className="small">Clavier : ← → ↑ et Espace · Record : {best}</p>
        </div>
      )}

      {status === 'dead' && (
        <div className="screen">
          <p className="reason">{deathReason}</p>
          <div className="big">{score}</div>
          <p>{score >= best && score > 0 ? 'Nouveau record !' : `Record : ${best}`}</p>
          <p className="small">
            <span className="coin-icon" /> {coins} pièces
          </p>
          <button onClick={start}>Rejouer</button>
        </div>
      )}
    </div>
  );
}
