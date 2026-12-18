import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Animated "% in sync" ring. */
const SyncRing = ({ pct, label = 'in sync' }: { pct: number; label?: string }) => {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? pct : 0);
  const r = 62;
  const c = 2 * Math.PI * r;

  useEffect(() => {
    if (reduced) {
      setShown(pct);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1100);
      setShown(Math.round(pct * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pct, reduced]);

  return (
    <div className="relative w-44 h-44" role="img" aria-label={`${pct}% ${label}`}>
      <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
        <circle cx="75" cy="75" r={r} fill="none" stroke="hsl(0 0% 100% / 0.08)" strokeWidth="10" />
        <circle
          cx="75"
          cy="75"
          r={r}
          fill="none"
          stroke="hsl(var(--crimson-glow))"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown / 100)}
          style={{ filter: 'drop-shadow(0 0 8px hsl(var(--crimson-vivid) / 0.7))' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-4xl text-foreground">{shown}%</span>
        <span className="text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
    </div>
  );
};

export default SyncRing;
