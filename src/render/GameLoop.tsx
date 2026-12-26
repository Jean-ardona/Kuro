import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RENDER } from '../game/config';
import { createGenerator } from '../game/generator';
import { createGame, step } from '../game/simulation';
import { createControls } from '../input/controls';
import type { Controls } from '../input/controls';
import { createBallView } from './ballView';
import { createCameraRig } from './cameraRig';
import { createCoinView } from './coinView';
import { createObstacleView } from './obstacleView';
import { createSceneryView } from './sceneryView';
import { createTrackView } from './trackView';

function createRun() {
  const seed = Math.floor(Math.random() * 2 ** 32);
  const game = createGame(seed);
  return { game, generator: createGenerator(seed, game.path), deadFor: 0, recenteredAt: 0 };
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
      createCoinView(),
      ball,
    ];
    return { ball, views, rig: createCameraRig(), origin: new Vector3() };
  }, []);
  const run = useRef(createRunOnce());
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

  useFrame(({ camera }, delta) => {
    const { views, rig, origin } = scene;
    let current = run.current();

    if (!current.game.ball.alive) {
      current.deadFor += delta;
      if (current.deadFor >= RENDER.restartDelay) {
        current = run.current(true);
        controls.current?.clear();
        origin.set(0, 0, 0);
        for (const view of views) view.reset();
        rig.reset();
      }
    }
    const { game, generator } = current;

    generator.update(game.ball.s, game);
    step(game, delta, controls.current?.actions ?? []);
    controls.current?.clear();

    // Recentrage : les positions envoyées à la carte graphique restent petites.
    if (game.ball.s - current.recenteredAt >= RENDER.recenterEvery) {
      current.recenteredAt = game.ball.s;
      origin.set(0, 0, 0);
      game.path.toWorld(game.ball.s, 0, 0, origin);
    }

    // Une fois mort, tout se fige sauf les effets.
    for (const view of views) view.update(game, origin, delta);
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

/** Crée la première partie au premier appel, une nouvelle quand `restart` est vrai. */
function createRunOnce() {
  let current: ReturnType<typeof createRun> | null = null;
  return (restart = false) => {
    if (!current || restart) current = createRun();
    return current;
  };
}
