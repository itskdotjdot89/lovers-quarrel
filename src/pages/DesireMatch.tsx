import { useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Crown, Flame, Heart, HelpCircle, Loader2, Smartphone, X } from 'lucide-react';
import { toast } from 'sonner';
import Screen from '@/components/app/Screen';
import HeatToggle from '@/components/app/HeatToggle';
import HeartBurst from '@/components/app/HeartBurst';
import PartnerLinkCard from '@/components/app/PartnerLinkCard';
import { DES } from '@/data/desire';
import { DesireAnswer, desireItemsFor, mutualMatches } from '@/lib/desire';
import { db } from '@/lib/db';
import { useCouple } from '@/hooks/useCouple';
import { usePaywall } from '@/contexts/PaywallContext';
import { loadNames } from '@/lib/names';
import { hapticSuccess, hapticTap } from '@/lib/haptics';
import { SpiceLevel } from '@/types/game';

type Answers = Record<string, DesireAnswer>;
type Stage = 'setup' | 'swipe' | 'pass' | 'results';

const DesireMatch = () => {
  const { isPremium, openPaywall } = usePaywall();
  const { user, linked, partnerName } = useCouple();
  const queryClient = useQueryClient();
  const names = useMemo(() => loadNames(), []);
  const remote = linked && !!user;

  const [heat, setHeat] = useState<SpiceLevel>('standard');
  const [stage, setStage] = useState<Stage>('setup');
  const [player, setPlayer] = useState<0 | 1>(0);
  const [index, setIndex] = useState(0);
  const [localAnswers, setLocalAnswers] = useState<[Answers, Answers]>([{}, {}]);
  const [drag, setDrag] = useState(0);
  const startX = useRef<number | null>(null);
  const [burst, setBurst] = useState(0);

  const items = useMemo(() => desireItemsFor(heat), [heat]);

  // Linked couples: your own answers plus the mutual matches (never a partner's "no").
  const remoteQuery = useQuery({
    queryKey: ['desire', user?.id ?? null],
    enabled: remote && isPremium,
    refetchInterval: stage === 'results' ? 15000 : false,
    queryFn: async () => {
      const [mine, matches, count] = await Promise.all([
        db.from('desire_answers').select('item_id, answer'),
        db.rpc('desire_matches'),
        db.rpc('partner_desire_count'),
      ]);
      if (mine.error) throw mine.error;
      if (matches.error) throw matches.error;
      const answers: Answers = {};
      for (const row of (mine.data ?? []) as { item_id: string; answer: DesireAnswer }[]) answers[row.item_id] = row.answer;
      return { answers, matches: (matches.data ?? []) as string[], partnerCount: (count.data as number) ?? 0 };
    },
  });

  if (!isPremium) {
    return (
      <Screen title="Desire Match">
        <div className="flex-1 flex flex-col justify-center">
          <div className="glass-card p-7 text-center space-y-4">
            <Crown className="w-10 h-10 mx-auto text-gold" />
            <h2 className="font-display text-2xl text-foreground">Find what you both want</h2>
            <p className="text-sm text-muted-foreground">
              Each of you swipes Yes, Maybe or No in private. Only the things you BOTH said yes or maybe to are ever shown.
            </p>
            <button type="button" onClick={openPaywall} className="press btn-crimson w-full h-12 rounded-xl font-semibold">Unlock Desire Match</button>
          </div>
        </div>
      </Screen>
    );
  }

  const myRemote = remoteQuery.data?.answers ?? {};
  const pending = remote ? items.filter((i) => !myRemote[i.id]) : items;
  const current = pending[remote ? 0 : index];

  const answer = async (value: DesireAnswer) => {
    if (!current) return;
    hapticTap(value === 'yes' ? 'medium' : 'light');
    setDrag(0);
    if (remote) {
      queryClient.setQueryData(['desire', user!.id], (old: typeof remoteQuery.data) =>
        old ? { ...old, answers: { ...old.answers, [current.id]: value } } : old,
      );
      const { error } = await db.from('desire_answers').upsert(
        { user_id: user!.id, item_id: current.id, answer: value, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,item_id' },
      );
      if (error) {
        toast.error('Could not save that answer');
        queryClient.invalidateQueries({ queryKey: ['desire'] });
        return;
      }
      if (pending.length <= 1) {
        await queryClient.invalidateQueries({ queryKey: ['desire'] });
        setStage('results');
        hapticSuccess();
        setBurst((b) => b + 1);
      }
      return;
    }
    const nextAnswers: [Answers, Answers] = [{ ...localAnswers[0] }, { ...localAnswers[1] }];
    nextAnswers[player][current.id] = value;
    setLocalAnswers(nextAnswers);
    if (index + 1 < items.length) {
      setIndex(index + 1);
    } else if (player === 0) {
      setStage('pass');
    } else {
      setStage('results');
      hapticSuccess();
      setBurst((b) => b + 1);
    }
  };

  const start = () => {
    setIndex(0);
    setPlayer(0);
    setLocalAnswers([{}, {}]);
    setStage(remote && pending.length === 0 ? 'results' : 'swipe');
  };

  const matchIds = remote
    ? (remoteQuery.data?.matches ?? []).filter((id) => items.some((i) => i.id === id))
    : mutualMatches(localAnswers[0], localAnswers[1]);
  const matches = DES.filter((d) => matchIds.includes(d.id));

  return (
    <Screen title="Desire Match" subtitle="Private swipes. Only mutual matches show." onBack={stage === 'setup' ? undefined : () => setStage('setup')}>
      {stage === 'setup' && (
        <div className="space-y-4">
          <div className="glass-card p-5 space-y-3">
            <p className="text-sm font-semibold text-foreground">Heat level</p>
            <HeatToggle value={heat} onChange={setHeat} />
            <p className="text-xs text-muted-foreground">{items.length} ideas at this level.</p>
          </div>
          {!remote && (
            <>
              <div className="glass-card p-4 flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-crimson-glow shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">
                  On one phone: {names[0]} swipes first, then passes to {names[1]}. Nothing is saved, and neither of you sees the other's swipes.
                </p>
              </div>
              <PartnerLinkCard compact />
            </>
          )}
          {remote && (
            <p className="text-sm text-muted-foreground text-center">
              Linked with {partnerName}. Swipe on your own phone, any time.
            </p>
          )}
          <button type="button" onClick={start} disabled={remote && remoteQuery.isLoading} className="press btn-crimson w-full h-14 rounded-2xl text-lg font-semibold">
            {remote && pending.length === 0 ? 'See our matches' : 'Start swiping'}
          </button>
        </div>
      )}

      {stage === 'pass' && (
        <div className="flex-1 flex flex-col justify-center">
          <div className="glass-card p-7 text-center space-y-4 page-enter">
            <Smartphone className="w-10 h-10 mx-auto text-crimson-glow" />
            <p className="text-muted-foreground font-card text-lg">Pass to</p>
            <p className="font-display text-4xl text-foreground">{names[1]}</p>
            <p className="text-xs text-muted-foreground">{names[0]}'s swipes are hidden.</p>
            <button type="button" onClick={() => { setPlayer(1); setIndex(0); setStage('swipe'); }} className="press btn-crimson w-full h-12 rounded-xl font-semibold">
              I'm {names[1]}, ready
            </button>
          </div>
        </div>
      )}

      {stage === 'swipe' && current && (
        <div className="flex-1 flex flex-col gap-5">
          <div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-crimson-glow rounded-full transition-all" style={{ width: `${((items.length - pending.length + (remote ? 0 : index)) / items.length) * 100}%` }} />
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              {remote ? 'Your private swipes' : `${names[player]}'s private swipes`} · {remote ? items.length - pending.length + 1 : index + 1} of {items.length}
            </p>
          </div>
          <div className="flex-1 flex items-center">
            <div
              key={current.id + player}
              className="deal-in glass-card w-full p-8 min-h-[260px] flex flex-col items-center justify-center text-center gap-4 touch-pan-y select-none"
              style={{ transform: `translateX(${drag}px) rotate(${drag / 22}deg)`, transition: startX.current === null ? 'transform 0.2s' : 'none' }}
              onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
              onTouchMove={(e) => { if (startX.current !== null) setDrag(e.touches[0].clientX - startX.current); }}
              onTouchEnd={() => {
                startX.current = null;
                if (drag > 90) answer('yes');
                else if (drag < -90) answer('no');
                else setDrag(0);
              }}
            >
              <span className="flex text-crimson-glow" aria-label={`Heat ${current.h} of 3`}>
                {Array.from({ length: current.h }).map((_, i) => <Flame key={i} className="w-4 h-4" fill="currentColor" />)}
              </span>
              <p className="font-card text-2xl leading-snug text-foreground">{current.t}</p>
              <p className="text-xs text-muted-foreground">Swipe right for yes, left for no</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <button type="button" onClick={() => answer('no')} className="press btn-ghost-glass h-16 rounded-2xl flex flex-col items-center justify-center gap-1 text-sm">
              <X className="w-5 h-5" /> No
            </button>
            <button type="button" onClick={() => answer('maybe')} className="press btn-ghost-glass h-16 rounded-2xl flex flex-col items-center justify-center gap-1 text-sm">
              <HelpCircle className="w-5 h-5 text-gold" /> Maybe
            </button>
            <button type="button" onClick={() => answer('yes')} className="press btn-crimson h-16 rounded-2xl flex flex-col items-center justify-center gap-1 text-sm font-semibold">
              <Check className="w-5 h-5" /> Yes
            </button>
          </div>
        </div>
      )}

      {stage === 'results' && (
        <div className="space-y-4 page-enter">
          <div className="relative glass-card p-6 text-center">
            <HeartBurst burstKey={burst} />
            <Heart className="w-8 h-8 mx-auto text-crimson-glow mb-2" fill="currentColor" />
            <p className="font-display text-3xl text-foreground">{matches.length}</p>
            <p className="text-sm text-muted-foreground">{matches.length === 1 ? 'thing you both want' : 'things you both want'}</p>
          </div>
          {remote && remoteQuery.isFetching && <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />}
          {remote && (remoteQuery.data?.partnerCount ?? 0) < items.length && (
            <p className="text-center text-sm text-muted-foreground">
              Waiting on {partnerName}. More matches can appear as they swipe.
            </p>
          )}
          {matches.map((m) => (
            <div key={m.id} className="glass-card p-4 flex items-center gap-3">
              <span className="flex text-crimson-glow shrink-0">
                {Array.from({ length: m.h }).map((_, i) => <Flame key={i} className="w-3.5 h-3.5" fill="currentColor" />)}
              </span>
              <p className="font-card text-lg text-foreground">{m.t}</p>
            </div>
          ))}
          {matches.length === 0 && (
            <p className="text-center text-sm text-muted-foreground">No mutual matches at this heat level yet. Everything else stays private.</p>
          )}
          <button type="button" onClick={() => setStage('setup')} className="press btn-ghost-glass w-full h-12 rounded-xl text-sm">Try another heat level</button>
        </div>
      )}
    </Screen>
  );
};

export default DesireMatch;
