import { Flame } from 'lucide-react';
import { SpiceLevel } from '@/types/game';
import { cn } from '@/lib/utils';

const LEVELS: { id: SpiceLevel; label: string; flames: number }[] = [
  { id: 'soft', label: 'Soft', flames: 1 },
  { id: 'standard', label: 'Standard', flames: 2 },
  { id: 'spicy', label: 'Spicy', flames: 3 },
];

interface HeatToggleProps {
  value: SpiceLevel;
  onChange: (level: SpiceLevel) => void;
}

/** Sliding Soft / Standard / Spicy toggle with 1-3 flames. */
const HeatToggle = ({ value, onChange }: HeatToggleProps) => {
  const index = LEVELS.findIndex((l) => l.id === value);
  return (
    <div role="radiogroup" aria-label="Heat level" className="relative grid grid-cols-3 p-1 rounded-2xl bg-black/30 border border-white/10">
      <div
        className="absolute top-1 bottom-1 rounded-xl btn-crimson transition-transform duration-300 ease-out"
        style={{ width: 'calc((100% - 0.5rem) / 3)', left: '0.25rem', transform: `translateX(${index * 100}%)` }}
      />
      {LEVELS.map((level) => (
        <button
          key={level.id}
          type="button"
          role="radio"
          aria-checked={value === level.id}
          onClick={() => onChange(level.id)}
          className={cn(
            'press relative z-10 py-2.5 rounded-xl flex flex-col items-center gap-1 text-sm font-medium',
            value === level.id ? 'text-white' : 'text-muted-foreground',
          )}
        >
          <span className="flex" aria-hidden="true">
            {Array.from({ length: level.flames }).map((_, i) => (
              <Flame key={i} className="w-4 h-4" fill="currentColor" />
            ))}
          </span>
          {level.label}
        </button>
      ))}
    </div>
  );
};

export default HeatToggle;
