import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Shape } from 'three';

function ContextLossHandler({ onUnavailable }) {
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    function handleLoss(event) {
      event.preventDefault();
      onUnavailable();
    }
    canvas.addEventListener('webglcontextlost', handleLoss);
    // Fiber intentionally loses the context when disposing a Canvas. Stop
    // observing first so switching the effect off is not treated as a fault.
    return () => canvas.removeEventListener('webglcontextlost', handleLoss);
  }, [canvas, onUnavailable]);

  return null;
}

function QuotationMarks({ target }) {
  const sculpture = useRef(null);
  const elapsed = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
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

  useFrame((_, delta) => {
    const group = sculpture.current;
    // Only advance while rendering. Clamp the first resumed frame to avoid a jump.
    const step = Math.min(delta, 0.05);
    elapsed.current = (elapsed.current + step) % 7;
    const phase = elapsed.current * Math.PI * 2 / 7;
    pointer.current.x = MathUtils.damp(pointer.current.x, target.current.x, 9, step);
    pointer.current.y = MathUtils.damp(pointer.current.y, target.current.y, 9, step);
    group.position.y = 0.1 + Math.sin(phase) * 0.09;
    group.rotation.x = 0.08 + Math.sin(phase) * 0.12 + pointer.current.x;
    group.rotation.y = -0.12 + Math.sin(phase) * 0.4 + pointer.current.y;
    group.rotation.z = 0.08 + Math.sin(phase) * 0.055;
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
  const target = useRef({ x: 0, y: 0 });
  const container = useRef(null);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);

  useEffect(() => {
    const syncVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', syncVisibility);
    const observer = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
      : null;
    if (observer) observer.observe(container.current);
    else setInView(true);
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility);
      observer?.disconnect();
    };
  }, []);

  function move(event) {
    if (event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    target.current = {
      x: MathUtils.clamp((event.clientY - bounds.top) / bounds.height - 0.5, -0.5, 0.5) * 0.3,
      y: MathUtils.clamp((event.clientX - bounds.left) / bounds.width - 0.5, -0.5, 0.5) * 0.3,
    };
  }

  function settle() {
    target.current = { x: 0, y: 0 };
  }

  return (
    <div ref={container} className="quote-scene" onPointerMove={move} onPointerLeave={settle}>
      <Canvas frameloop={inView && pageVisible ? 'always' : 'never'} dpr={[1, 1.5]} camera={{ position: [0, 0, 3.5], fov: 35 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        onCreated={onReady}>
        <ContextLossHandler onUnavailable={onUnavailable} />
        <ambientLight intensity={1.6} />
        <directionalLight position={[3, 4, 5]} intensity={3} />
        <directionalLight position={[-3, -1, 2]} intensity={0.8} color="#9cc5b2" />
        <QuotationMarks target={target} />
      </Canvas>
    </div>
  );
}
