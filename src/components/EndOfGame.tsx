import { useMemo, useState } from 'react';
import { Crown, Heart, Home, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import AppBackground from '@/components/app/AppBackground';
import SyncRing from '@/components/app/SyncRing';
import CoachInsight from '@/components/app/CoachInsight';
import { RecapItem, computeRoundStats } from '@/lib/roundRecap';
import { CoachResult, requestRoundInsight } from '@/lib/coach';
import { usePaywall } from '@/contexts/PaywallContext';
import { useAuthUser } from '@/hooks/useAuthUser';
import { hapticSuccess } from '@/lib/haptics';

interface EndOfGameProps {
  items: RecapItem[];
  loading?: boolean;
  totalCards: number;
  skipped: number;
  favorites: number;
  deckId?: string;
  onPlayAgain: () => void;
  onHome: () => void;
}

/** End of a round: "% in sync" ring, stats, per-player recap and the AI Round insight. */
const EndOfGame = ({ items, loading, totalCards, skipped, favorites, deckId, onPlayAgain, onHome }: EndOfGameProps) => {
  const { isPremium, openPaywall } = usePaywall();
  const { user } = useAuthUser();
  const stats = useMemo(() => computeRoundStats(items), [items]);
  const [insight, setInsight] = useState<CoachResult | null>(null);
  const [asking, setAsking] = useState(false);
  const answeredItems = items.filter((i) => i.answers.length > 0);

  const askInsight = async () => {
    if (!isPremium) return openPaywall();
    if (!user) return toast.info('Sign in to get your Round insight');
    setAsking(true);
    try {
      setInsight(await requestRoundInsight(answeredItems, deckId));
      hapticSuccess();
    } catch (e) {
      console.error('Round insight error', e);
      const text = e instanceof Error ? e.message : '';
      toast.error(/Answer a few/i.test(text) ? text : 'The Round insight is not available right now.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Round complete">
      <AppBackground />
      <div className="relative max-w-xl mx-auto px-4 pt-safe pb-safe space-y-5 page-enter">
        <header className="text-center pt-4">
          <p className="text-[11px] uppercase tracking-[0.25em] text-crimson-soft">Round complete</p>
          <h1 className="font-display text-3xl text-foreground mt-1">That was a good one</h1>
        </header>

        <div className="flex justify-center">
          {stats.syncPct !== null ? (
            <SyncRing pct={stats.syncPct} />
          ) : (
            <div className="w-44 h-44 rounded-full border-[10px] border-white/10 flex flex-col items-center justify-center">
              <Heart className="w-8 h-8 text-crimson-glow mb-1" fill="currentColor" />
              <span className="font-display text-3xl text-foreground">{stats.answered}</span>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">answered</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Cards', value: totalCards },
            { label: stats.comparable > 0 ? 'Matches' : 'Answered', value: stats.comparable > 0 ? `${stats.matched}/${stats.comparable}` : stats.answered },
            { label: favorites > 0 ? 'Favourites' : 'Passed', value: favorites > 0 ? favorites : skipped },
          ].map((s) => (
            <div key={s.label} className="glass-card p-3 text-center">
              <p className="font-display text-2xl text-foreground">{s.value}</p>
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {insight ? (
          <CoachInsight result={insight} />
        ) : (
          <button type="button" onClick={askInsight} disabled={asking || loading || answeredItems.length === 0} className="press btn-crimson w-full h-14 rounded-2xl font-semibold flex items-center justify-center gap-2">
            {asking ? <Loader2 className="w-5 h-5 animate-spin" /> : isPremium ? <Sparkles className="w-5 h-5" /> : <Crown className="w-5 h-5" />}
            {asking ? 'Reading your round…' : 'Get our AI Round insight'}
            {!isPremium && <span className="text-[10px] font-bold tracking-wider bg-black/25 px-1.5 py-0.5 rounded">PRO</span>}
          </button>
        )}

        <section className="space-y-3" aria-label="Answer recap">
          <h2 className="font-display text-lg text-crimson-soft">Your answers</h2>
          {loading ? (
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
          ) : answeredItems.length === 0 ? (
            <p className="glass-card p-5 text-center text-sm text-muted-foreground">No answers were recorded this round.</p>
          ) : (
            answeredItems.map((item) => {
              const matched = item.answers.length === 2 && !!item.answers[0].choice && item.answers[0].choice === item.answers[1].choice;
              return (
                <article key={item.cardId} className="glass-card p-4 space-y-2">
                  <p className="font-card text-lg text-foreground leading-snug">{item.question}</p>
                  {item.answers.map((a, i) => (
                    <p key={i} className="text-sm text-foreground/90">
                      <span className="text-muted-foreground">{a.name}: </span>{a.text}
                    </p>
                  ))}
                  {matched && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-crimson-glow">
                      <Heart className="w-3 h-3" fill="currentColor" /> You matched!
                    </span>
                  )}
                </article>
              );
            })
          )}
        </section>

        <div className="grid grid-cols-2 gap-3 pb-2">
          <button type="button" onClick={onHome} className="press btn-ghost-glass h-12 rounded-xl flex items-center justify-center gap-2 text-sm">
            <Home className="w-4 h-4" /> Home
          </button>
          <button type="button" onClick={onPlayAgain} className="press btn-crimson h-12 rounded-xl font-semibold flex items-center justify-center gap-2">
            <RotateCcw className="w-4 h-4" /> Play again
          </button>
        </div>
      </div>
    </div>
  );
};

export default EndOfGame;
