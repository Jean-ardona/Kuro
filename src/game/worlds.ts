/** Ordre des mondes : on part du Métal, puis chaque portail mène au hasard vers un autre. */
import { START_MATERIAL } from './config';
import { createRng, deriveSeed } from './rng';
import { MATERIALS } from './rules';
import type { Material } from './types';

export function worldAt(seed: number, index: number): Material {
  const rng = createRng(deriveSeed(seed, 'worlds'));
  let world: Material = START_MATERIAL;
  for (let i = 0; i < index; i++) world = rng.pick(MATERIALS.filter((m) => m !== world));
  return world;
}
