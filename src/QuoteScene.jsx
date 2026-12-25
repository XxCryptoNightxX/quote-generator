import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Shape } from 'three';

function QuotationMarks({ target, requestFrame }) {
  const sculpture = useRef(null);
  const invalidate = useThree((state) => state.invalidate);
  const comma = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-0.22, 0.28);
    shape.lineTo(0.22, 0.28);
    shape.lineTo(0.22, -0.05);
    shape.bezierCurveTo(0.22, -0.38, 0.02, -0.56, -0.22, -0.6);
    shape.lineTo(-0.22, -0.43);
    shape.bezierCurveTo(-0.04, -0.37, 0.01, -0.25, 0.01, -0.16);
    shape.lineTo(-0.22, -0.16);
    shape.closePath();
    return shape;
  }, []);

  useEffect(() => {
    requestFrame.current = invalidate;
    return () => { requestFrame.current = null; };
  }, [invalidate, requestFrame]);

  useFrame((_, delta) => {
    const group = sculpture.current;
    const x = target.current.x;
    const y = target.current.y;
    group.rotation.x = MathUtils.damp(group.rotation.x, x, 9, Math.min(delta, 0.05));
    group.rotation.y = MathUtils.damp(group.rotation.y, y, 9, Math.min(delta, 0.05));
    if (Math.abs(group.rotation.x - x) + Math.abs(group.rotation.y - y) > 0.001) {
      invalidate();
    }
  });

  return (
    <group ref={sculpture} rotation={[0.08, -0.12, 0.08]} position={[0, 0.1, 0]}>
      {[-0.34, 0.34].map((x) => (
        <mesh key={x} position={[x, 0, -0.1]} rotation={[0, 0, Math.PI]}>
          <extrudeGeometry args={[comma, { depth: 0.2, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.055, bevelThickness: 0.055, curveSegments: 16 }]} />
          <meshStandardMaterial color="#efddb6" metalness={0.55} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export default function QuoteScene({ onReady, onUnavailable }) {
  const target = useRef({ x: 0.08, y: -0.12 });
  const requestFrame = useRef(null);

  function move(event) {
    if (event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    target.current = {
      x: MathUtils.clamp((event.clientY - bounds.top) / bounds.height - 0.5, -0.5, 0.5) * 0.3,
      y: MathUtils.clamp((event.clientX - bounds.left) / bounds.width - 0.5, -0.5, 0.5) * 0.3,
    };
    requestFrame.current?.();
  }

  function settle() {
    target.current = { x: 0.08, y: -0.12 };
    requestFrame.current?.();
  }

  return (
    <div className="quote-scene" onPointerMove={move} onPointerLeave={settle}>
      <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 0, 3.5], fov: 35 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (event) => {
            event.preventDefault();
            onUnavailable();
          }, { once: true });
          onReady();
        }}>
        <ambientLight intensity={1.6} />
        <directionalLight position={[3, 4, 5]} intensity={3} />
        <directionalLight position={[-3, -1, 2]} intensity={0.8} color="#9cc5b2" />
        <QuotationMarks target={target} requestFrame={requestFrame} />
      </Canvas>
    </div>
  );
}
