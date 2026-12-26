/** Le prochain portail. Sa couleur est toujours la même : il ne dit pas où il mène. */
import { Mesh, MeshBasicMaterial, TorusGeometry, Matrix4, Vector3 } from 'three';
import { PORTAL_EVERY, TRACK_WIDTH } from '../game/config';
import { createTrackSample } from '../game/path';
import type { View } from './view';

export function createPortalView(): View {
  const geometry = new TorusGeometry(TRACK_WIDTH / 2 + 0.4, 0.22, 10, 48);
  const material = new MeshBasicMaterial({ color: '#b46bff' });
  const object = new Mesh(geometry, material);
  object.frustumCulled = false;
  const frame = createTrackSample();
  const right = new Vector3();
  const up = new Vector3();
  const back = new Vector3();
  const basis = new Matrix4();

  return {
    object,
    update(game, origin) {
      game.path.sample((game.portals + 1) * PORTAL_EVERY, frame);
      basis.makeBasis(right.copy(frame.right), up.copy(frame.up), back.copy(frame.tangent).negate());
      object.quaternion.setFromRotationMatrix(basis);
      object.position.copy(frame.pos).addScaledVector(up, 1).sub(origin);
      // Hors de la piste déjà construite, on ne l'affiche pas.
      object.visible = (game.portals + 1) * PORTAL_EVERY - game.ball.s < 150;
    },
    reset() {},
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
