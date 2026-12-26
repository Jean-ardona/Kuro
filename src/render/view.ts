/** Base commune des vues 3D : elles lisent la partie et déplacent leurs objets. */

import { Color, InstancedMesh, Matrix4, Vector3 } from 'three';
import type { BufferGeometry, Material, Object3D } from 'three';
import type { TrackSample } from '../game/path';
import type { GameState } from '../game/simulation';

export interface View {
  object: Object3D;
  /** `origin` est à soustraire de toutes les positions monde. */
  update(game: GameState, origin: Vector3, dt: number): void;
  /** Nouvelle partie. */
  reset(): void;
  dispose(): void;
}

export function createInstances(
  geometry: BufferGeometry,
  material: Material,
  capacity: number,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, capacity);
  // La boîte englobante ne suit pas les instances : on désactive le tri par visibilité.
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh;
}

const right = new Vector3();
const up = new Vector3();
const back = new Vector3();
const position = new Vector3();
const matrix = new Matrix4();

/** Pose une instance à `x` à droite et `y` au-dessus de la piste, à l'échelle donnée. */
export function addInstance(
  mesh: InstancedMesh,
  frame: TrackSample,
  origin: Vector3,
  x: number,
  y: number,
  sx = 1,
  sy = 1,
  sz = 1,
): void {
  if (mesh.count >= mesh.instanceMatrix.count) return;
  position
    .copy(frame.pos)
    .addScaledVector(right.copy(frame.right), x)
    .addScaledVector(up.copy(frame.up), y)
    .sub(origin);
  back.copy(frame.tangent).negate();
  matrix.makeBasis(right.multiplyScalar(sx), up.multiplyScalar(sy), back.multiplyScalar(sz));
  matrix.setPosition(position);
  mesh.setMatrixAt(mesh.count++, matrix);
}

export const color = (value: string) => new Color(value);
