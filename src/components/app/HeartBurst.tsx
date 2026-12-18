import { Heart } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const PARTICLES = Array.from({ length: 10 }).map((_, i) => {
  const angle = (i / 10) * Math.PI * 2;
  const dist = 54 + (i % 3) * 22;
  return {
    bx: `${Math.round(Math.cos(angle) * dist)}px`,
    by: `${Math.round(Math.sin(angle) * dist) - 20}px`,
    br: `${(i % 2 ? 1 : -1) * (12 + i * 3)}deg`,
    delay: `${(i % 4) * 30}ms`,
    size: 12 + (i % 3) * 5,
  };
});

/** Hearts fly out from the centre. Change `burstKey` to replay; renders nothing with Reduce Motion. */
const HeartBurst = ({ burstKey }: { burstKey: number }) => {
  const reduced = useReducedMotion();
  if (reduced || burstKey === 0) return null;
  return (
    <div key={burstKey} className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      {PARTICLES.map((p, i) => (
        <Heart
          key={i}
          className="burst-heart absolute text-crimson-glow"
          fill="currentColor"
          style={{
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
            ['--bx' as string]: p.bx,
            ['--by' as string]: p.by,
            ['--br' as string]: p.br,
          }}
        />
      ))}
    </div>
  );
};

export default HeartBurst;
