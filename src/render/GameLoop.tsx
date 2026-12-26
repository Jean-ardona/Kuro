import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, PerspectiveCamera, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RENDER, WORLD_LOOK } from '../game/config';
import { createGenerator } from '../game/generator';
import { createGame, step } from '../game/simulation';
import { createControls } from '../input/controls';
import type { Controls } from '../input/controls';
import { useRunStore } from '../state/runStore';
import { createBallView } from './ballView';
import { createCameraRig } from './cameraRig';
import { createCoinView } from './coinView';
import { createPortalView } from './portalView';
import { createObstacleView } from './obstacleView';
import { createSceneryView } from './sceneryView';
import { createTrackView } from './trackView';

function createRun(runId: number) {
  const seed = Math.floor(Math.random() * 2 ** 32);
  const game = createGame(seed);
  const generator = createGenerator(seed, game.path);
  return { runId, game, generator, recenteredAt: 0, hudAge: 0 };
}

interface Props {
  /** Élément où écrire les fps et les appels de dessin (`?debug`). */
  debug: HTMLElement | null;
}

/** La seule boucle de jeu. Elle modifie les objets Three.js sans rendu React. */
export default function GameLoop({ debug }: Props) {
  const gl = useThree((state) => state.gl);
  const scene = useMemo(() => {
    const ball = createBallView();
    const views = [
      createTrackView(),
      createSceneryView(),
      createObstacleView(),
      createPortalView(),
      createCoinView(),
      ball,
    ];
    return { ball, views, rig: createCameraRig(), origin: new Vector3() };
  }, []);
  const run = useRef<ReturnType<typeof createRun> | null>(null);
  const controls = useRef<Controls | null>(null);
  const meter = useRef({ frames: 0, time: 0 });

  useEffect(() => {
    controls.current = createControls(window);
    return () => controls.current?.dispose();
  }, []);

  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.ball.setEnvironment(environment.texture);
    return () => {
      scene.ball.setEnvironment(null);
      environment.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useEffect(
    () => () => {
      for (const view of scene.views) view.dispose();
    },
    [scene],
  );

  useFrame(({ camera, scene: world }, delta) => {
    const { views, rig, origin } = scene;
    const store = useRunStore.getState();
    let current = run.current;
    if (!current || current.runId !== store.runId) {
      current = run.current = createRun(store.runId);
      controls.current?.clear();
      origin.set(0, 0, 0);
      for (const view of views) view.reset();
      rig.reset();
    }
    const { game, generator } = current;

    generator.update(game.ball.s, game);
    const { sky } = WORLD_LOOK[game.ball.material];
    (world.background as Color).set(sky);
    world.fog?.color.set(sky);
    if (store.status === 'playing') {
      step(game, delta, controls.current?.actions ?? []);
      publish(current, delta);
    }
    // Les gestes faits dans les menus ne comptent pas.
    controls.current?.clear();
    // Recentrage : les positions envoyées à la carte graphique restent petites.
    if (game.ball.s - current.recenteredAt >= RENDER.recenterEvery) {
      current.recenteredAt = game.ball.s;
      origin.set(0, 0, 0);
      game.path.toWorld(game.ball.s, 0, 0, origin);
    }

    // Menu et pause : tout est figé. Après la mort, seuls les effets continuent.
    const frozen = store.status === 'menu' || store.status === 'paused';
    const effectsDelta = frozen ? 0 : delta;
    for (const view of views) view.update(game, origin, effectsDelta);
    rig.update(camera as PerspectiveCamera, game, origin, delta);

    if (debug) {
      const m = meter.current;
      m.frames++;
      m.time += delta;
      if (m.time >= 0.5) {
        // `gl.info` décrit l'image précédente.
        debug.textContent =
          `${Math.round(m.frames / m.time)} fps · ${gl.info.render.calls} dessins` +
          ` · ${Math.round(game.ball.s)} m`;
        m.frames = 0;
        m.time = 0;
      }
    }
  });

  return (
    <>
      {scene.views.map((view) => (
        <primitive key={view.object.uuid} object={view.object} />
      ))}
    </>
  );
}

/** Transmet la partie à l'interface : la mort et la matière tout de suite, le reste 10 fois par seconde. */
function publish(run: ReturnType<typeof createRun>, delta: number): void {
  const { game } = run;
  const store = useRunStore.getState();
  if (!game.ball.alive) {
    store.die(game.deathReason!, game.score, game.coinCount);
    return;
  }
  if (store.material !== game.ball.material) {
    useRunStore.setState({ material: game.ball.material });
  }
  run.hudAge += delta;
  if (run.hudAge < RENDER.hudInterval) return;
  run.hudAge = 0;
  if (store.score !== game.score || store.coins !== game.coinCount) {
    useRunStore.setState({ score: game.score, coins: game.coinCount });
  }
}
