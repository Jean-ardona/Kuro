/** Caméra basse derrière la balle, lissée, au champ qui s'élargit avec la vitesse. */

import { Vector3 } from 'three';
import type { PerspectiveCamera } from 'three';
import { CAMERA, MAX_SPEED, START_SPEED } from '../game/config';
import { createTrackSample } from '../game/path';
import type { GameState } from '../game/simulation';

export function createCameraRig() {
  const frame = createTrackSample();
  const anchor = new Vector3();
  const goal = new Vector3();
  const goalTarget = new Vector3();
  const offset = new Vector3();
  const targetOffset = new Vector3();
  const target = new Vector3();
  let snap = true;

  return {
    reset() {
      snap = true;
    },
    update(camera: PerspectiveCamera, game: GameState, origin: Vector3, dt: number): void {
      const { path, ball } = game;
      // Pendant une chute, la caméra reste au niveau de la piste.
      const lift = Math.max(ball.y, 0) * CAMERA.airFollow;
      anchor.copy(path.sample(ball.s, frame).pos);

      path.sample(ball.s - CAMERA.back, frame);
      goal
        .copy(frame.pos)
        .addScaledVector(goalTarget.copy(frame.up), CAMERA.up + lift)
        .addScaledVector(goalTarget.copy(frame.right), CAMERA.lateral * ball.x)
        .sub(anchor);
      path.sample(ball.s + CAMERA.lookAhead, frame);
      goalTarget
        .copy(frame.pos)
        .addScaledVector(target.copy(frame.up), CAMERA.lookUp + lift)
        .addScaledVector(target.copy(frame.right), CAMERA.lookLateral * ball.x)
        .sub(anchor);

      // On lisse l'écart à la balle, pas la position : la caméra ne prend pas de retard.
      const blend = snap ? 1 : 1 - Math.exp(-CAMERA.damping * dt);
      snap = false;
      offset.lerp(goal, blend);
      targetOffset.lerp(goalTarget, blend);

      anchor.sub(origin);
      camera.position.copy(anchor).add(offset);
      camera.lookAt(target.copy(anchor).add(targetOffset));

      const base = camera.aspect < 1 ? CAMERA.fovPortrait : CAMERA.fovLandscape;
      const speed = Math.min(Math.max((ball.speed - START_SPEED) / (MAX_SPEED - START_SPEED), 0), 1);
      const fov = base + CAMERA.fovSpeedBoost * speed;
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    },
  };
}
