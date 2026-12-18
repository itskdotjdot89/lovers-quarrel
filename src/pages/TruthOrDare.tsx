import { useMemo, useRef, useState } from 'react';
import { Crown, Lock, MapPin, SkipForward, Video } from 'lucide-react';
import Screen from '@/components/app/Screen';
import { DA, LV, TR, TodVariant } from '@/data/truthOrDare';
import { TURNS_PER_LEVEL, isLevelLocked, levelForTurn, pickPrompt, playableLevel } from '@/lib/truthOrDare';
import { usePaywall } from '@/contexts/PaywallContext';
import { loadNames } from '@/lib/names';
import { hapticSuccess, hapticTap } from '@/lib/haptics';
import { cn } from '@/lib/utils';

const TruthOrDare = () => {
  const { isPremium, openPaywall } = usePaywall();
  const names = useMemo(() => loadNames(), []);
  const [variant, setVariant] = useState<TodVariant | null>(null);
  const [turn, setTurn] = useState(0);
  const [prompt, setPrompt] = useState<{ kind: 'Truth' | 'Dare'; text: string } | null>(null);
  const used = useRef(new Set<string>());

  const level = playableLevel(turn, isPremium);
  const wantsLocked = isLevelLocked(levelForTurn(turn), isPremium);
  const lv = LV[level];
  const player = names[turn % 2];

  const draw = (kind: 'Truth' | 'Dare') => {
    if (!variant) return;
    const list = kind === 'Truth' ? TR[level] : DA[variant][level];
    const text = pickPrompt(list, used.current);
    used.current.add(text);
    setPrompt({ kind, text });
    hapticTap('medium');
  };

  const next = (done: boolean) => {
    if (done) hapticSuccess();
    setPrompt(null);
    setTurn((t) => t + 1);
  };

  if (!variant) {
    return (
      <Screen title="Truth or Dare" subtitle="Four levels. Pass anytime.">
        <div className="space-y-4">
          {([
            { id: 'inperson', title: 'In person', desc: 'Same room, same couch.', icon: MapPin },
            { id: 'distance', title: 'Long distance', desc: 'Made for a video call.', icon: Video },
          ] as const).map(({ id, title, desc, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setVariant(id)} className="press glass-card w-full p-6 flex items-center gap-4 text-left">
              <span className="w-14 h-14 rounded-2xl bg-crimson-vivid/20 flex items-center justify-center shrink-0">
                <Icon className="w-7 h-7 text-crimson-glow" />
              </span>
              <span>
                <span className="block font-display text-xl text-foreground">{title}</span>
                <span className="block text-sm text-muted-foreground">{desc}</span>
              </span>
            </button>
          ))}
          <div className="glass-card p-4 space-y-2">
            {LV.map((l, i) => (
              <div key={l.n} className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: l.c }} />
                <span className="text-sm text-foreground font-medium w-24">{l.n}</span>
                <span className="text-xs text-muted-foreground flex-1">{l.s}</span>
                {isLevelLocked(i, isPremium) && <Lock className="w-3.5 h-3.5 text-gold" aria-label="Pro" />}
              </div>
            ))}
          </div>
        </div>
      </Screen>
    );
  }

  return (
    <Screen title="Truth or Dare" subtitle={variant === 'inperson' ? 'In person' : 'Long distance'} onBack={() => { setVariant(null); setTurn(0); setPrompt(null); }}>
      <div className="flex-1 flex flex-col gap-5">
        {/* Heat meter */}
        <div aria-label={`Heat level ${level + 1} of 4: ${lv.n}`}>
          <div className="flex gap-1.5 mb-2">
            {LV.map((l, i) => {
              const fill = i < level ? 1 : i === level ? ((turn % TURNS_PER_LEVEL) + 1) / TURNS_PER_LEVEL : 0;
              return (
                <div key={l.n} className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(i === level && wantsLocked ? 1 : fill) * 100}%`, background: l.c }} />
                </div>
              );
            })}
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-lg" style={{ color: lv.c }}>{lv.n}</span>
            <span className="text-xs text-muted-foreground">{lv.s}</span>
          </div>
        </div>

        {wantsLocked && (
          <button type="button" onClick={openPaywall} className="press glass-card p-3 flex items-center gap-3 text-left">
            <Crown className="w-5 h-5 text-gold shrink-0" />
            <span className="text-sm text-foreground flex-1">Intimate and After Dark are Pro. You're staying on Flirty.</span>
            <span className="text-xs text-crimson-glow font-semibold">Unlock</span>
          </button>
        )}

        <div className="flex-1 flex flex-col justify-center">
          {prompt ? (
            <div key={prompt.text} className="deal-in glass-card p-7 text-center space-y-5" style={{ borderColor: `${lv.c}66` }}>
              <p className="text-[11px] uppercase tracking-[0.25em]" style={{ color: lv.c }}>{prompt.kind} · {player}</p>
              <p className="font-card text-2xl leading-snug text-foreground">{prompt.text}</p>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => next(false)} className="press btn-ghost-glass flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-sm">
                  <SkipForward className="w-4 h-4" /> Pass
                </button>
                <button type="button" onClick={() => next(true)} className="press btn-crimson flex-1 h-12 rounded-xl font-semibold">Done</button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-6 page-enter">
              <div>
                <p className="text-muted-foreground font-card text-lg">It's your turn,</p>
                <p className="font-display text-4xl text-foreground">{player}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(['Truth', 'Dare'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => draw(kind)}
                    className={cn('press h-28 rounded-2xl font-display text-2xl', kind === 'Dare' ? 'btn-crimson' : 'glass-card text-foreground')}
                  >
                    {kind}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => next(false)} className="press text-sm text-muted-foreground underline underline-offset-4">Pass this turn</button>
            </div>
          )}
        </div>
        <p className="text-center text-xs text-muted-foreground">Turn {turn + 1} · Only do what feels good for both of you.</p>
      </div>
    </Screen>
  );
};

export default TruthOrDare;
