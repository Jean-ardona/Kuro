/** Three.js a besoin de WebGL 2. */
export function hasWebGL(): boolean {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    // Ce contexte d'essai est rendu tout de suite : le navigateur en limite le nombre.
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}
