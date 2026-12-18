import { Check, Crown, Flame, Heart, MessageCircle, Snowflake } from 'lucide-react';
import { Deck } from '@/types/game';
import { cn } from '@/lib/utils';

interface DeckCardProps {
  deck: Deck;
  selected: boolean;
  onToggle: () => void;
  locked?: boolean;
}

const ICONS = { flame: Flame, chat: MessageCircle, heart: Heart, snow: Snowflake };

/** A deck drawn as a stack of playing cards that fans out when picked. */
const DeckCard = ({ deck, selected, onToggle, locked = false }: DeckCardProps) => {
  const [from, to] = deck.colors ?? ['hsl(var(--crimson-vivid))', 'hsl(var(--crimson-deep))'];
  const Icon = ICONS[deck.icon ?? 'heart'];
  const face = { background: `linear-gradient(150deg, ${from}, ${to})` };

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className={cn(
        'press glass-card w-full p-4 flex items-center gap-5 text-left',
        selected && 'ring-2 ring-crimson-glow/70',
      )}
    >
      <span className="relative w-20 h-28 shrink-0 ml-3" aria-hidden="true">
        {[-1, 0].map((layer) => (
          <span
            key={layer}
            className="absolute inset-0 rounded-xl border border-white/20 opacity-70 transition-transform duration-300 ease-out"
            style={{
              ...face,
              transform: selected
                ? `rotate(${layer === -1 ? -16 : -8}deg) translate(${layer === -1 ? -12 : -6}px, 2px)`
                : `translate(${layer === -1 ? -6 : -3}px, ${layer === -1 ? 6 : 3}px)`,
            }}
          />
        ))}
        <span
          className="absolute inset-0 rounded-xl border border-white/30 shadow-elevated flex items-center justify-center transition-transform duration-300 ease-out"
          style={{ ...face, transform: selected ? 'rotate(6deg) translate(6px, -2px)' : 'none' }}
        >
          <Icon className="w-8 h-8 text-white drop-shadow" />
        </span>
      </span>

      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-2 flex-wrap">
          <span className="font-display text-xl text-foreground">{deck.name}</span>
          {deck.isNew && <span className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-teal/20 text-teal">NEW</span>}
          {locked && (
            <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-gold/15 text-gold">
              <Crown className="w-3 h-3" /> PRO
            </span>
          )}
        </span>
        <span className="block font-card text-sm text-muted-foreground leading-snug mt-0.5">{deck.description}</span>
        <span className="block text-xs text-muted-foreground mt-1.5">{deck.cardCount} cards</span>
      </span>

      <span
        className={cn(
          'w-6 h-6 rounded-full border flex items-center justify-center shrink-0',
          selected ? 'bg-crimson-vivid border-crimson-glow' : 'border-white/20',
        )}
      >
        {selected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
      </span>
    </button>
  );
};

export default DeckCard;
