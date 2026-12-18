import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Crown, Heart, Home as HomeIcon, Loader2, MapPin, Sparkles, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { BUD, DateIdea, IDEAS, TIME, VIBES, WHERE } from '@/data/dates';
import { matchIdeas } from '@/lib/dateIdeas';
import { db } from '@/lib/db';
import { supabase } from '@/integrations/supabase/client';
import { useAuthUser } from '@/hooks/useAuthUser';
import { usePaywall } from '@/contexts/PaywallContext';
import { hapticSuccess } from '@/lib/haptics';
import { cn } from '@/lib/utils';

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('press chip px-3.5 py-1.5 text-sm', on && 'chip-on')}>
    {children}
  </button>
);

const WHERE_LABEL: Record<string, string> = { home: 'At home', out: 'Going out', either: 'Home or out' };

interface SavedRow {
  id: string;
  user_id: string;
  title: string;
  idea: DateIdea;
}

const Dates = () => {
  const navigate = useNavigate();
  const { user } = useAuthUser();
  const { isPremium, openPaywall } = usePaywall();
  const queryClient = useQueryClient();
  const [vibes, setVibes] = useState<string[]>([]);
  const [budget, setBudget] = useState<string | null>(null);
  const [where, setWhere] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [extra, setExtra] = useState('');
  const [aiIdeas, setAiIdeas] = useState<DateIdea[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [tab, setTab] = useState<'ideas' | 'saved'>('ideas');

  const matches = useMemo(() => matchIdeas(IDEAS, { vibes, budget, where, time }), [vibes, budget, where, time]);

  const saved = useQuery({
    queryKey: ['saved-dates', user?.id ?? null],
    enabled: !!user,
    retry: false,
    queryFn: async () => {
      const { data, error } = await db.from('saved_date_ideas').select('id, user_id, title, idea').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as SavedRow[];
    },
  });
  const savedRows = saved.data ?? [];
  const mySaved = (title: string) => savedRows.find((r) => r.title === title && r.user_id === user?.id);

  const toggleSave = useMutation({
    mutationFn: async (idea: DateIdea) => {
      if (!user) throw new Error('signin');
      const existing = mySaved(idea.title);
      const { error } = existing
        ? await db.from('saved_date_ideas').delete().eq('id', existing.id)
        : await db.from('saved_date_ideas').insert({ user_id: user.id, title: idea.title, idea });
      if (error) throw error;
      return !existing;
    },
    onSuccess: (added) => {
      if (added) hapticSuccess();
      toast.success(added ? 'Saved to your favourites' : 'Removed from favourites');
      queryClient.invalidateQueries({ queryKey: ['saved-dates'] });
    },
    onError: (e) => {
      if (e instanceof Error && e.message === 'signin') {
        toast.info('Sign in to save date ideas');
        navigate('/auth');
      } else toast.error('Could not save that idea. Please try again.');
    },
  });

  const askAi = async () => {
    if (!isPremium) return openPaywall();
    if (!user) {
      toast.info('Sign in to get AI picks');
      return navigate('/auth');
    }
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('date-ideas', { body: { vibes, budget, where, time, extra } });
      if (error) throw error;
      if (data?.error) throw new Error(typeof data.error === 'string' ? data.error : 'Could not get ideas');
      setAiIdeas(((data?.ideas ?? []) as DateIdea[]).map((i) => ({ ...i, ai: true })));
      hapticSuccess();
    } catch (e) {
      console.error('date-ideas error', e);
      toast.error('AI picks are not available right now. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleVibe = (v: string) => setVibes((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));

  const IdeaCard = ({ idea }: { idea: DateIdea }) => {
    const isSaved = !!mySaved(idea.title);
    return (
      <article className="glass-card p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            {idea.ai && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-crimson-glow mb-1">
                <Sparkles className="w-3 h-3" /> AI PICK
              </span>
            )}
            <h3 className="font-display text-lg text-foreground leading-tight">{idea.title}</h3>
            <p className="text-sm text-muted-foreground mt-1">{idea.why}</p>
          </div>
          <button
            type="button"
            aria-label={isSaved ? 'Remove from favourites' : 'Save to favourites'}
            aria-pressed={isSaved}
            onClick={() => toggleSave.mutate(idea)}
            className={cn('press w-10 h-10 rounded-full flex items-center justify-center shrink-0', isSaved ? 'bg-crimson-vivid/25 text-crimson-glow' : 'btn-ghost-glass text-muted-foreground')}
          >
            <Heart className="w-5 h-5" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">{idea.where === 'home' ? <HomeIcon className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}{WHERE_LABEL[idea.where] ?? idea.where}</span>
          <span className="flex items-center gap-1"><Wallet className="w-3.5 h-3.5" />{idea.cost}</span>
          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{idea.dur}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {idea.v.map((v) => <span key={v} className="chip px-2.5 py-0.5 text-[11px]">{v}</span>)}
        </div>
        <ol className="space-y-1.5">
          {idea.steps.map((step, i) => (
            <li key={i} className="flex gap-2.5 text-sm text-foreground/90">
              <span className="w-5 h-5 rounded-full bg-crimson-vivid/20 text-crimson-glow text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        {idea.card && (
          <p className="font-card text-base italic text-crimson-soft border-t border-white/10 pt-3">Ask each other: "{idea.card}"</p>
        )}
      </article>
    );
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl text-foreground">Date ideas</h1>
        <p className="text-sm text-muted-foreground">Pick a mood. We'll plan the rest.</p>
      </header>

      <div className="grid grid-cols-2 p-1 rounded-2xl bg-black/30 border border-white/10" role="tablist">
        {(['ideas', 'saved'] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn('press py-2 rounded-xl text-sm font-medium', tab === id ? 'btn-crimson' : 'text-muted-foreground')}>
            {id === 'ideas' ? 'Find ideas' : `Saved${savedRows.length ? ` (${savedRows.length})` : ''}`}
          </button>
        ))}
      </div>

      {tab === 'saved' ? (
        <div className="space-y-4">
          {!user ? (
            <div className="glass-card p-6 text-center space-y-3">
              <p className="text-sm text-muted-foreground">Sign in to keep your favourite date ideas.</p>
              <button type="button" onClick={() => navigate('/auth')} className="press btn-crimson h-11 px-6 rounded-xl font-semibold">Sign in</button>
            </div>
          ) : saved.isLoading ? (
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
          ) : savedRows.length === 0 ? (
            <p className="glass-card p-6 text-center text-sm text-muted-foreground">Tap the heart on any idea to save it here.</p>
          ) : (
            savedRows.map((row) => <IdeaCard key={row.id} idea={row.idea} />)
          )}
        </div>
      ) : (
        <>
          <section className="glass-card p-5 space-y-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Vibe</p>
              <div className="flex flex-wrap gap-2">
                {VIBES.map((v) => <Chip key={v} on={vibes.includes(v)} onClick={() => toggleVibe(v)}>{v}</Chip>)}
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Budget</p>
              <div className="flex flex-wrap gap-2">
                {BUD.map((b) => <Chip key={b} on={budget === b} onClick={() => setBudget(budget === b ? null : b)}>{b}</Chip>)}
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Where</p>
              <div className="flex flex-wrap gap-2">
                {WHERE.map(([id, label]) => <Chip key={id} on={where === id} onClick={() => setWhere(where === id ? null : id)}>{label}</Chip>)}
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Time</p>
              <div className="flex flex-wrap gap-2">
                {TIME.map(([id, label]) => <Chip key={id} on={time === label} onClick={() => setTime(time === label ? null : label)}>{label}</Chip>)}
              </div>
            </div>
            <div>
              <label htmlFor="date-extra" className="text-xs uppercase tracking-widest text-muted-foreground mb-2 block">Anything else? (optional)</label>
              <input
                id="date-extra"
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                maxLength={300}
                placeholder="It's our anniversary, we love jazz…"
                className="w-full h-11 rounded-xl bg-black/30 border border-white/10 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-crimson-vivid/60"
              />
            </div>
            <button type="button" onClick={askAi} disabled={aiLoading} className="press btn-crimson w-full h-12 rounded-xl font-semibold flex items-center justify-center gap-2">
              {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isPremium ? <Sparkles className="w-4 h-4" /> : <Crown className="w-4 h-4" />}
              {aiLoading ? 'Planning your dates…' : 'AI picks for us'}
              {!isPremium && <span className="text-[10px] font-bold tracking-wider bg-black/25 px-1.5 py-0.5 rounded">PRO</span>}
            </button>
          </section>

          {aiIdeas.length > 0 && (
            <section className="space-y-4" aria-label="AI picks">
              {aiIdeas.map((idea) => <IdeaCard key={`ai-${idea.title}`} idea={idea} />)}
            </section>
          )}

          <section className="space-y-4" aria-label="Curated ideas">
            <p className="text-sm text-muted-foreground">
              {matches.length} curated {matches.length === 1 ? 'idea fits' : 'ideas fit'}
            </p>
            {matches.length === 0 ? (
              <p className="glass-card p-6 text-center text-sm text-muted-foreground">Nothing fits all of those picks. Try loosening the budget or time.</p>
            ) : (
              matches.map((idea) => <IdeaCard key={idea.title} idea={idea} />)
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Dates;
