import { useState } from 'react';
import { Flame, Heart, Loader2, Lock, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import Screen from '@/components/app/Screen';
import HeartBurst from '@/components/app/HeartBurst';
import { useDailyCard } from '@/hooks/useDailyCard';
import { hapticSuccess } from '@/lib/haptics';
import { cn } from '@/lib/utils';

const DECK_LABEL: Record<string, string> = { love_drunk: 'Love Drunk', real_talk: 'Real Talk', freaky: 'Freaky' };

const DailyCard = () => {
  const daily = useDailyCard();
  const { card, names, answers, locked, both, remote } = daily;
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [handedOver, setHandedOver] = useState(false);
  const [burst, setBurst] = useState(0);

  // Whose answer is being typed right now
  const player: 0 | 1 = remote ? 0 : locked[0] ? 1 : 0;
  const canAnswer = remote ? !locked[0] : !both;
  const needsHandover = !remote && locked[0] && !locked[1] && !handedOver;
  const matched = card.t === 'tot' && both && answers[0] === answers[1];

  const submit = async (value: string) => {
    setSaving(true);
    try {
      await daily.lockIn(player, value);
      setDraft('');
      hapticSuccess();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save your answer');
    } finally {
      setSaving(false);
    }
  };

  const reveal = () => {
    setRevealed(true);
    hapticSuccess();
    if (matched) setBurst((b) => b + 1);
  };

  return (
    <Screen
      title="Daily Card"
      subtitle="One card a day, answered by both of you"
      right={
        <div className="glass-card !rounded-full px-3 py-1.5 flex items-center gap-1.5" aria-label={`Streak ${daily.streak.current} days, best ${daily.streak.best}`}>
          <Flame className={cn('w-4 h-4 text-gold', daily.streak.current > 0 && 'flame-flicker')} fill="currentColor" />
          <span className="text-sm font-semibold text-foreground">{daily.streak.current}</span>
          <span className="text-[11px] text-muted-foreground">best {daily.streak.best}</span>
        </div>
      }
    >
      <div className="flex-1 flex flex-col gap-4">
        <div className="relative glass-card p-6 deal-in">
          <HeartBurst burstKey={burst} />
          <p className="text-[11px] uppercase tracking-[0.2em] text-crimson-soft mb-3">{DECK_LABEL[card.deck]}</p>
          <p className="font-card text-2xl leading-snug text-foreground">{card.q}</p>
        </div>

        <p className="text-center text-sm text-muted-foreground" role="status">{daily.status}</p>

        {daily.loading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : daily.error ? (
          <p className="glass-card p-4 text-sm text-muted-foreground text-center">
            We couldn't load your shared answers right now. Please try again in a moment.
          </p>
        ) : needsHandover ? (
          <div className="glass-card p-6 text-center space-y-4 page-enter">
            <Smartphone className="w-10 h-10 mx-auto text-crimson-glow" />
            <div>
              <p className="text-muted-foreground font-card text-lg">Pass to</p>
              <p className="font-display text-3xl text-foreground">{names[1]}</p>
            </div>
            <p className="text-xs text-muted-foreground">{names[0]}'s answer is locked in and hidden.</p>
            <button type="button" onClick={() => setHandedOver(true)} className="press btn-crimson w-full h-12 rounded-xl font-semibold">
              I'm {names[1]}, show me the card
            </button>
          </div>
        ) : canAnswer ? (
          <div className="glass-card p-5 space-y-3">
            <p className="text-sm font-semibold text-foreground">{remote ? 'Your answer' : `${names[player]}'s answer`}</p>
            {card.t === 'tot' ? (
              <div className="grid gap-3">
                {[card.a!, card.b!].map((option) => (
                  <button
                    key={option}
                    type="button"
                    disabled={saving}
                    onClick={() => submit(option)}
                    className="press btn-ghost-glass rounded-xl py-4 px-4 font-card text-lg"
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  placeholder="Say it honestly…"
                  aria-label="Your answer"
                  className="w-full rounded-xl bg-black/30 border border-white/10 p-3 font-card text-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-crimson-vivid/60 resize-none"
                />
                <button
                  type="button"
                  disabled={saving || !draft.trim()}
                  onClick={() => submit(draft)}
                  className="press btn-crimson w-full h-12 rounded-xl font-semibold flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  Lock in
                </button>
              </>
            )}
            <p className="text-xs text-muted-foreground text-center">Hidden until you have both locked in.</p>
          </div>
        ) : !both ? (
          <div className="glass-card p-6 text-center space-y-2">
            <Lock className="w-8 h-8 mx-auto text-crimson-glow" />
            <p className="text-foreground font-semibold">Your answer is locked in</p>
            <p className="text-sm text-muted-foreground">You'll both see the answers as soon as {names[1]} locks in too.</p>
          </div>
        ) : !revealed ? (
          <button type="button" onClick={reveal} className="press btn-crimson w-full h-14 rounded-2xl text-lg font-semibold">
            Reveal both answers
          </button>
        ) : (
          <div className="space-y-3 page-enter">
            {matched && (
              <div className="pop-in mx-auto w-fit flex items-center gap-2 px-4 py-2 rounded-full bg-crimson-vivid/20 border border-crimson-vivid/40 text-foreground font-semibold">
                <Heart className="w-4 h-4 text-crimson-glow" fill="currentColor" /> You matched!
              </div>
            )}
            {[0, 1].map((i) => (
              <div key={i} className="glass-card p-4">
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground mb-1">{names[i]}</p>
                <p className="font-card text-xl text-foreground whitespace-pre-wrap">{answers[i]}</p>
              </div>
            ))}
            <p className="text-center text-xs text-muted-foreground">Come back tomorrow for a new card and keep the streak going.</p>
          </div>
        )}
      </div>
    </Screen>
  );
};

export default DailyCard;
