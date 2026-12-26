import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ACCELERATION,
  BALL_R,
  DEATH,
  GRAVITY,
  LANES,
  MATERIALS,
  MATERIAL_INFO,
  MAX_SPEED,
  START_SPEED,
} from './config';
import { geo, mats } from './assets';
import { useGame } from './store';
import { consumeInputs } from './input';
import {
  BARRIER_HEIGHT,
  OBSTACLE_DEPTH,
  Track,
  type Coin,
  type Decor,
  type Floor,
  type Obstacle,
} from './track';

const GENERATE_AHEAD = 140;
const GLASS_BONUS = 25;

interface Effect {
  id: number;
  z: number;
}

export function World() {
  const track = useMemo(() => {
    const t = new Track();
    t.ensure(GENERATE_AHEAD, START_SPEED, 0);
    return t;
  }, []);
  const [, forceRender] = useState(0);
  const [effects, setEffects] = useState<Effect[]>([]);

  const ballRef = useRef<THREE.Mesh>(null!);
  const lightRef = useRef<THREE.DirectionalLight>(null!);
  const coinsRef = useRef<THREE.Group>(null!);
  const abyssRef = useRef<THREE.Mesh>(null!);
  const { camera, scene } = useThree();

  const ballMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: MATERIAL_INFO.stone.color,
        roughness: MATERIAL_INFO.stone.roughness,
        metalness: 0,
        flatShading: true,
        emissiveIntensity: 0.7,
      }),
    [],
  );
  useEffect(() => () => ballMat.dispose(), [ballMat]);

  const tmp = useMemo(() => new THREE.Color(), []);

  // État de la simulation, modifié à chaque frame sans passer par React.
  const sim = useRef({
    d: 0,
    x: 0,
    lane: 1,
    y: 0,
    vy: 0,
    speed: START_SPEED,
    grounded: true,
    time: 0,
    shake: 0,
    pop: 0,
    bonus: 0,
    lastScore: -1,
  });

  useEffect(() => {
    const sky = MATERIAL_INFO.stone.sky;
    scene.background = new THREE.Color(sky);
    scene.fog = new THREE.Fog(sky, 30, 95);
    mats.terrain.color.set(MATERIAL_INFO.stone.terrain);
    const target = lightRef.current.target;
    scene.add(target);
    return () => {
      scene.remove(target);
    };
  }, [scene]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const s = sim.current;
    const game = useGame.getState();
    let floor = track.floorAt(s.d);

    if (game.status === 'playing') {
      let changed = false;
      s.time += dt;

      for (const action of consumeInputs()) {
        if (action === 'left') s.lane = Math.max(0, s.lane - 1);
        else if (action === 'right') s.lane = Math.min(2, s.lane + 1);
        else if (action === 'jump' && s.grounded) {
          s.vy = MATERIAL_INFO[MATERIALS[useGame.getState().material]].jump;
          s.grounded = false;
        } else if (action === 'switch') {
          useGame.getState().cycleMaterial();
          s.pop = 1;
        }
        // 'card' : sera utilisé pour les cartes.
      }
      const mat = MATERIALS[useGame.getState().material];

      // Mouvement
      s.speed = Math.min(MAX_SPEED, START_SPEED + s.time * ACCELERATION);
      s.d += s.speed * dt;
      s.x += (LANES[s.lane] - s.x) * Math.min(1, dt * 15);
      floor = track.floorAt(s.d);
      if (s.grounded && !floor) s.grounded = false;
      if (!s.grounded) {
        s.vy -= GRAVITY * dt;
        s.y += s.vy * dt;
        if (floor && s.vy <= 0 && s.y <= 0 && s.y > -0.35) {
          s.y = 0;
          s.vy = 0;
          s.grounded = true;
        }
      }

      // Règles des matières et collisions
      let death: string | null = null;
      if (s.grounded && floor?.kind === 'water' && mat !== 'wood') death = DEATH.water;
      if (s.grounded && floor?.kind === 'lava' && mat !== 'metal') death = DEATH.lava;
      if (s.y < -4) death = DEATH.fall;

      for (const o of track.obstacles) {
        if (death) break;
        if (o.broken || Math.abs(o.d - s.d) > OBSTACLE_DEPTH[o.kind] / 2 + BALL_R) continue;
        if (!o.lanes.some((l) => Math.abs(LANES[l] - s.x) < 0.9)) continue;
        if (o.kind === 'pillar') death = DEATH.pillar;
        else if (o.kind === 'barrier' && s.y < BARRIER_HEIGHT - 0.05) death = DEATH.barrier;
        else if (o.kind === 'electric' && mat === 'metal') death = DEATH.electric;
        else if (o.kind === 'glass') {
          if (mat === 'stone') {
            o.broken = true;
            s.bonus += GLASS_BONUS;
            s.shake = 0.35;
            changed = true;
            setEffects((e) => [...e, { id: o.id, z: -o.d }]);
          } else death = DEATH.glass;
        }
      }

      for (const c of track.coins) {
        if (c.taken || Math.abs(c.d - s.d) > 0.8) continue;
        if (Math.abs(LANES[c.lane] - s.x) < 0.8 && s.y < 1.4) {
          c.taken = true;
          game.addCoin();
          changed = true;
        }
      }

      if (track.ensure(s.d + GENERATE_AHEAD, s.speed, s.d)) changed = true;
      if (track.cleanup(s.d - 25)) changed = true;

      const score = Math.floor(s.d + s.bonus);
      if (score !== s.lastScore) {
        s.lastScore = score;
        game.setScore(score);
      }
      if (death) game.die(death);
      if (changed) forceRender((v) => v + 1);
    }

    // ---- Visuel ----
    const t = state.clock.elapsedTime;
    const info = MATERIAL_INFO[MATERIALS[useGame.getState().material]];
    const k = Math.min(1, dt * 8);

    // La balle prend l'apparence de sa matière.
    ballMat.color.lerp(tmp.set(info.color), k);
    ballMat.roughness += (info.roughness - ballMat.roughness) * k;
    ballMat.metalness += (info.metalness - ballMat.metalness) * k;
    const onLava = s.grounded && floor?.kind === 'lava';
    ballMat.emissive.lerp(tmp.set(onLava ? '#ff4400' : '#000000'), k);

    s.pop = Math.max(0, s.pop - dt * 5);
    const onWater = s.grounded && floor?.kind === 'water';
    const bob = onWater ? -0.12 + Math.sin(t * 7) * 0.04 : 0;
    const ball = ballRef.current;
    ball.position.set(s.x, s.y + BALL_R + bob, -s.d);
    ball.scale.setScalar(BALL_R * (1 + s.pop * 0.35));
    if (game.status === 'playing') ball.rotation.x -= (s.speed * dt) / BALL_R;

    // Le monde réagit à la matière (direction artistique B).
    const bg = scene.background as THREE.Color;
    bg.lerp(tmp.set(info.sky), k * 0.5);
    (scene.fog as THREE.Fog).color.copy(bg);
    mats.terrain.color.lerp(tmp.set(info.terrain), k * 0.5);

    const light = lightRef.current;
    light.color.lerp(tmp.set(info.light), k * 0.5);
    light.position.set(s.x + 5, 12, -s.d + 3);
    light.target.position.set(s.x, 0, -s.d - 5);

    mats.lava.emissiveIntensity = 1.1 + Math.sin(t * 3) * 0.3;
    mats.electric.emissiveIntensity = Math.random() < 0.15 ? 0.3 : 2;
    for (const c of coinsRef.current.children) c.rotation.y = t * 3;
    abyssRef.current.position.set(0, -14, -s.d - 40);

    // Caméra : plus large et plus haute en mode portrait pour voir les 3 voies.
    const cam = camera as THREE.PerspectiveCamera;
    const portrait = cam.aspect < 1;
    const fov = portrait ? 72 : 58;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const far = portrait ? 1.35 : 1;
    s.shake = Math.max(0, s.shake - dt);
    const sh = s.shake * 0.5;
    cam.position.set(
      s.x * 0.6 + (Math.random() - 0.5) * sh,
      3.4 * far + s.y * 0.3 + (Math.random() - 0.5) * sh,
      -s.d + 6.5 * far,
    );
    cam.lookAt(s.x * 0.8, 0.6, -s.d - 6);
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#8a7a6a', 0.55]} />
      <directionalLight
        ref={lightRef}
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />

      <mesh ref={ballRef} geometry={geo.ball} material={ballMat} castShadow />

      {track.floors.map((f) => (
        <FloorView key={f.id} f={f} />
      ))}
      {track.obstacles.map((o) => (o.broken ? null : <ObstacleView key={o.id} o={o} />))}
      <group ref={coinsRef}>
        {track.coins.map((c) => (c.taken ? null : <CoinView key={c.id} c={c} />))}
      </group>
      {track.decor.map((x) => (
        <DecorView key={x.id} x={x} />
      ))}
      {effects.map((e) => (
        <Shards
          key={e.id}
          z={e.z}
          onDone={() => setEffects((list) => list.filter((it) => it.id !== e.id))}
        />
      ))}

      <mesh ref={abyssRef} geometry={geo.plane} material={mats.abyss} rotation-x={-Math.PI / 2} scale={200} />
    </>
  );
}

const FloorView = memo(function FloorView({ f }: { f: Floor }) {
  const len = f.d1 - f.d0;
  const z = -(f.d0 + f.d1) / 2;
  if (f.kind === 'ground') {
    return (
      <group position={[0, 0, z]}>
        <mesh geometry={geo.box} material={mats.terrain} position={[0, -1.08, 0]} scale={[26, 2, len]} receiveShadow />
        <mesh geometry={geo.box} material={mats.track} position={[0, -0.5, 0]} scale={[5.2, 1, len]} receiveShadow />
        <mesh geometry={geo.box} material={mats.trackLine} position={[-0.8, 0.005, 0]} scale={[0.06, 0.01, len]} />
        <mesh geometry={geo.box} material={mats.trackLine} position={[0.8, 0.005, 0]} scale={[0.06, 0.01, len]} />
      </group>
    );
  }
  return (
    <mesh
      geometry={geo.box}
      material={f.kind === 'water' ? mats.water : mats.lava}
      position={[0, -0.7, z]}
      scale={[26, 1.1, len]}
      receiveShadow
    />
  );
});

const ObstacleView = memo(function ObstacleView({ o }: { o: Obstacle }) {
  const z = -o.d;
  switch (o.kind) {
    case 'pillar':
      return (
        <>
          {o.lanes.map((l) => (
            <mesh key={l} geometry={geo.box} material={mats.pillar} position={[LANES[l], 1.1, z]} scale={[1.2, 2.2, 1]} castShadow />
          ))}
        </>
      );
    case 'barrier':
      return (
        <>
          {o.lanes.map((l) => (
            <mesh
              key={l}
              geometry={geo.box}
              material={mats.barrier}
              position={[LANES[l], BARRIER_HEIGHT / 2, z]}
              scale={[1.5, BARRIER_HEIGHT, 0.35]}
              castShadow
            />
          ))}
        </>
      );
    case 'glass':
      return (
        <group position={[0, 0, z]}>
          <mesh geometry={geo.box} material={mats.glass} position={[0, 1.3, 0]} scale={[5.2, 2.6, 0.25]} />
          <mesh geometry={geo.box} material={mats.post} position={[-2.7, 1.3, 0]} scale={[0.25, 2.6, 0.3]} castShadow />
          <mesh geometry={geo.box} material={mats.post} position={[2.7, 1.3, 0]} scale={[0.25, 2.6, 0.3]} castShadow />
        </group>
      );
    case 'electric':
      return (
        <group position={[0, 0, z]}>
          <mesh geometry={geo.box} material={mats.post} position={[-2.7, 1.3, 0]} scale={[0.25, 2.6, 0.25]} castShadow />
          <mesh geometry={geo.box} material={mats.post} position={[2.7, 1.3, 0]} scale={[0.25, 2.6, 0.25]} castShadow />
          {[0.4, 0.9, 1.4, 1.9, 2.4].map((y) => (
            <mesh key={y} geometry={geo.box} material={mats.electric} position={[0, y, 0]} scale={[5.2, 0.06, 0.06]} />
          ))}
        </group>
      );
  }
});

const CoinView = memo(function CoinView({ c }: { c: Coin }) {
  return (
    <group position={[LANES[c.lane], 0.6, -c.d]}>
      <mesh geometry={geo.coin} material={mats.coin} rotation-x={Math.PI / 2} />
    </group>
  );
});

const DecorView = memo(function DecorView({ x }: { x: Decor }) {
  const s = x.scale;
  return (
    <group position={[x.x, -0.08, -x.d]} rotation-y={x.rotation}>
      {x.kind === 'tree' && (
        <>
          <mesh geometry={geo.cylinder} material={mats.trunk} position={[0, 0.3 * s, 0]} scale={[0.12 * s, 0.6 * s, 0.12 * s]} />
          <mesh geometry={geo.cone} material={mats.leaves} position={[0, 1.2 * s, 0]} scale={[0.6 * s, 1.4 * s, 0.6 * s]} />
        </>
      )}
      {x.kind === 'rock' && (
        <mesh geometry={geo.rock} material={mats.rock} position={[0, 0.2 * s, 0]} scale={0.5 * s} />
      )}
      {x.kind === 'house' && (
        <>
          <mesh geometry={geo.box} material={mats.house} position={[0, 0.45 * s, 0]} scale={[1.2 * s, 0.9 * s, 1 * s]} />
          <mesh
            geometry={geo.roof}
            material={mats.roof}
            position={[0, 1.2 * s, 0]}
            rotation-y={Math.PI / 4}
            scale={[0.95 * s, 0.6 * s, 0.95 * s]}
          />
        </>
      )}
    </group>
  );
});

/** Éclats de verre quand la balle en pierre casse une vitre. */
function Shards({ z, onDone }: { z: number; onDone: () => void }) {
  const ref = useRef<THREE.Group>(null!);
  const done = useRef(false);
  const life = useRef(0);
  const parts = useMemo(
    () =>
      Array.from({ length: 16 }, () => ({
        p: new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 2.4, 0),
        v: new THREE.Vector3((Math.random() - 0.5) * 6, 1 + Math.random() * 5, -2 - Math.random() * 8),
        spin: (Math.random() - 0.5) * 20,
      })),
    [],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    life.current += dt;
    ref.current.children.forEach((child, i) => {
      const part = parts[i];
      part.v.y -= 20 * dt;
      part.p.addScaledVector(part.v, dt);
      child.position.copy(part.p);
      child.rotation.x += part.spin * dt;
      child.rotation.y += part.spin * 0.7 * dt;
    });
    if (life.current > 1.2 && !done.current) {
      done.current = true;
      onDone();
    }
  });

  return (
    <group ref={ref} position={[0, 0, z]}>
      {parts.map((_, i) => (
        <mesh key={i} geometry={geo.shard} material={mats.glassShard} />
      ))}
    </group>
  );
}
