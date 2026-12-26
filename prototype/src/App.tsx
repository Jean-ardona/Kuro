import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { World } from './World';
import { Hud } from './Hud';
import { useGame } from './store';
import { bindInputs } from './input';

/** Carte d'environnement générée localement, pour que le Métal ait des reflets. */
function EnvironmentSetup() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.35;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

export default function App() {
  const runId = useGame((s) => s.runId);
  useEffect(() => bindInputs(), []);

  return (
    <>
      <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 60, near: 0.1, far: 200, position: [0, 4, 7] }}>
        <EnvironmentSetup />
        <World key={runId} />
      </Canvas>
      <Hud />
    </>
  );
}
