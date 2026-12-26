import { useEffect } from 'react';
import { onBackground } from '../platform/lifecycle';
import { useRunStore } from '../state/runStore';
import DeathScreen from './DeathScreen';
import Hud from './Hud';
import MenuScreen from './MenuScreen';
import PauseScreen from './PauseScreen';

/** L'écran à afficher selon l'état de la partie. */
export default function GameUi() {
  const status = useRunStore((s) => s.status);
  useEffect(() => onBackground(() => useRunStore.getState().pause()), []);

  if (status === 'menu') return <MenuScreen />;
  if (status === 'dead') return <DeathScreen />;
  return (
    <>
      <Hud />
      {status === 'paused' && <PauseScreen />}
    </>
  );
}
