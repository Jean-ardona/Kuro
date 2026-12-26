/** La balle, son apparence selon la matière, sa rotation et son ombre. */

import {
  CanvasTexture,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import type { Texture } from 'three';
import { BALL_LOOK, BALL_RADIUS, RENDER } from '../game/config';
import { createTrackSample } from '../game/path';
import type { Material } from '../game/types';
import type { View } from './view';

export interface BallView extends View {
  /** Reflets du Métal. */
  setEnvironment(texture: Texture | null): void;
}

function createShadowTexture(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(0,0,0,0.55)');
  gradient.addColorStop(0.6, 'rgba(0,0,0,0.35)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

export function createBallView(): BallView {
  const geometry = new IcosahedronGeometry(BALL_RADIUS, 1);
  const material = new MeshStandardMaterial({ flatShading: true });
  const ball = new Mesh(geometry, material);

  const shadowTexture = createShadowTexture();
  const shadowMaterial = new MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
  });
  const shadow = new Mesh(new PlaneGeometry(BALL_RADIUS * 2.6, BALL_RADIUS * 2.6), shadowMaterial);
  const object = new Group();
  object.add(ball, shadow);

  const frame = createTrackSample();
  const right = new Vector3();
  const up = new Vector3();
  const forward = new Vector3();
  const basis = new Matrix4();
  let look: Material | null = null;
  let pop = 0;
  let lastS = 0;

  function apply(next: Material): void {
    const { color, roughness, metalness } = BALL_LOOK[next];
    material.color.set(color);
    material.roughness = roughness;
    material.metalness = metalness;
    if (look !== null) pop = RENDER.popDuration;
    look = next;
  }

  return {
    object,
    setEnvironment(texture) {
      material.envMap = texture;
      material.envMapIntensity = 0.6;
      material.needsUpdate = true;
    },
    update(game, origin, dt) {
      const { path, ball: state, zones } = game;
      if (state.material !== look) apply(state.material);
      path.sample(state.s, frame);
      right.copy(frame.right);
      up.copy(frame.up);

      ball.position
        .copy(frame.pos)
        .addScaledVector(right, state.x)
        .addScaledVector(up, state.y + BALL_RADIUS)
        .sub(origin);
      ball.rotateOnWorldAxis(right, -(state.s - lastS) / BALL_RADIUS);
      lastS = state.s;
      pop = Math.max(0, pop - dt);
      ball.scale.setScalar(1 + 0.3 * Math.sin((pop / RENDER.popDuration) * Math.PI));

      let overGap = false;
      for (const zone of zones) {
        if (zone.kind === 'gap' && state.s >= zone.s0 && state.s <= zone.s1) overGap = true;
      }
      const height = Math.max(state.y, 0);
      const fade = Math.max(0, 1 - height / 3);
      shadow.visible = !overGap && fade > 0;
      shadowMaterial.opacity = fade;
      shadow.scale.setScalar(0.5 + 0.5 * fade);
      // Le disque est couché sur la piste.
      forward.copy(frame.tangent);
      basis.makeBasis(right, forward, up);
      shadow.quaternion.setFromRotationMatrix(basis);
      shadow.position
        .copy(frame.pos)
        .addScaledVector(right, state.x)
        .addScaledVector(up, 0.03)
        .sub(origin);
    },
    reset() {
      look = null;
      pop = 0;
      lastS = 0;
      ball.quaternion.identity();
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      shadow.geometry.dispose();
      shadowMaterial.dispose();
      shadowTexture.dispose();
    },
  };
}
