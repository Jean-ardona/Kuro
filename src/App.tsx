import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { COLORS, RENDER } from './game/config';
import GameLoop from './render/GameLoop';

const showDebug = new URLSearchParams(window.location.search).has('debug');

export default function App() {
  const [debug, setDebug] = useState<HTMLElement | null>(null);

  return (
    <>
      <Canvas
        dpr={[1, RENDER.maxDpr]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 70, near: 0.1, far: RENDER.fogFar + 10 }}
      >
        <color attach="background" args={[COLORS.sky]} />
        <fog attach="fog" args={[COLORS.sky, RENDER.fogNear, RENDER.fogFar]} />
        <hemisphereLight args={['#fff6e6', '#8a7a62', 2.2]} />
        <directionalLight position={[4, 8, 3]} intensity={1.6} />
        <GameLoop debug={debug} />
      </Canvas>
      {showDebug && <div ref={setDebug} className="debug" />}
    </>
  );
}
