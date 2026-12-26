/** Cycle de vie de l'application. Capacitor s'ajoutera ici. */

/** Appelle `callback` quand l'onglet ou l'application passe en arrière-plan. */
export function onBackground(callback: () => void): () => void {
  const listener = () => {
    if (document.hidden) callback();
  };
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
}
