import React, { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';

const QuoteScene = lazy(() => import('./QuoteScene.jsx'));
const EFFECT_KEY = 'quote-generator-3d-effect';

class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onUnavailable();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function readEffectPreference() {
  try {
    return window.localStorage.getItem(EFFECT_KEY) !== 'off';
  } catch {
    return true;
  }
}

export default function QuoteAccent() {
  const [enabled, setEnabled] = useState(readEffectPreference);
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);
  const active = enabled && !reducedMotion && !unavailable;
  const handleUnavailable = useCallback(() => setUnavailable(true), []);
  const handleReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  function toggleEffect() {
    const next = !enabled;
    setEnabled(next);
    setReady(false);
    try {
      window.localStorage.setItem(EFFECT_KEY, next ? 'on' : 'off');
    } catch {
      // The control still works when this browser cannot save preferences.
    }
  }

  return (
    <>
      <div className="featured-toolbar">
        <span className="featured-eyebrow">A little perspective</span>
        <button className="effect-toggle" type="button" aria-pressed={active}
          disabled={reducedMotion || unavailable} onClick={toggleEffect}
          title={reducedMotion ? 'Your device prefers reduced motion.' : unavailable ? '3D is unavailable in this browser.' : 'Turn the floating, rotating 3D quotation marks on or off.'}>
          {reducedMotion ? 'Animation off · reduced motion' : unavailable ? '3D unavailable' : `3D animation: ${active ? 'on' : 'off'}`}
        </button>
      </div>
      <div className={`quote-accent${active && ready ? ' quote-accent--ready' : ''}`} aria-hidden="true">
        <span className="quote-accent-fallback">“</span>
        {active && (
          <SceneBoundary onUnavailable={handleUnavailable}>
            <Suspense fallback={null}>
              <QuoteScene onReady={handleReady} onUnavailable={handleUnavailable} />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
    </>
  );
}
