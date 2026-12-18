import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { MOODS, PROMPTS } from '@/data/diary';
import { db } from '@/lib/db';
import { supabase } from '@/integrations/supabase/client';
import { groupByMonth } from '@/lib/months';
import { hapticSuccess } from '@/lib/haptics';
import { cn } from '@/lib/utils';

interface Entry {
  id: string;
  user_id: string;
  author_name: string | null;
  mood: string;
  prompt: string | null;
  body: string;
  created_at: string;
}

const Diary = ({ userId }: { userId: string }) => {
  const queryClient = useQueryClient();
  const [mood, setMood] = useState(MOODS[0]);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [body, setBody] = useState('');

  const entries = useQuery({
    queryKey: ['diary', userId],
    retry: false,
    queryFn: async () => {
      const { data, error } = await db
        .from('diary_entries')
        .select('id, user_id, author_name, mood, prompt, body, created_at')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as Entry[];
    },
  });

  const add = useMutation({
    mutationFn: async () => {
      const { data: profile } = await supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle();
      const { error } = await db.from('diary_entries').insert({
        user_id: userId,
        author_name: profile?.display_name ?? null,
        mood,
        prompt,
        body: body.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody('');
      setPrompt(null);
      hapticSuccess();
      toast.success('Saved to your diary');
      queryClient.invalidateQueries({ queryKey: ['diary'] });
    },
    onError: () => toast.error('Could not save your entry. Please try again.'),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from('diary_entries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['diary'] }),
    onError: () => toast.error('Could not delete that entry.'),
  });

  const groups = groupByMonth(entries.data ?? [], (e) => e.created_at);

  return (
    <div className="space-y-5">
      <form
        className="glass-card p-5 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim()) add.mutate();
        }}
      >
        <div className="flex justify-between" role="radiogroup" aria-label="Mood">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mood === m}
              onClick={() => setMood(m)}
              className={cn('press w-9 h-9 rounded-full text-xl flex items-center justify-center', mood === m ? 'bg-crimson-vivid/30 ring-1 ring-crimson-glow scale-110' : 'opacity-60')}
            >
              {m}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1">
          {PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={prompt === p}
              onClick={() => setPrompt(prompt === p ? null : p)}
              className={cn('press chip px-3 py-1.5 text-xs whitespace-nowrap shrink-0', prompt === p && 'chip-on')}
            >
              {p}
            </button>
          ))}
        </div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          maxLength={5000}
          aria-label="Diary entry"
          placeholder={prompt ?? 'Write something for the two of you…'}
          className="w-full rounded-xl bg-black/30 border border-white/10 p-3 font-card text-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-crimson-vivid/60 resize-none"
        />
        <button type="submit" disabled={add.isPending || !body.trim()} className="press btn-crimson w-full h-11 rounded-xl font-semibold flex items-center justify-center gap-2">
          {add.isPending && <Loader2 className="w-4 h-4 animate-spin" />} Save entry
        </button>
      </form>

      {entries.isLoading ? (
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
      ) : entries.isError ? (
        <p className="glass-card p-5 text-center text-sm text-muted-foreground">The diary can't be loaded right now. Please try again in a moment.</p>
      ) : groups.length === 0 ? (
        <p className="glass-card p-6 text-center text-sm text-muted-foreground">Your first entry starts your story. Pick a mood and write a line.</p>
      ) : (
        groups.map((group) => (
          <section key={group.label} className="space-y-3">
            <h2 className="font-display text-lg text-crimson-soft">{group.label}</h2>
            {group.rows.map((entry) => (
              <article key={entry.id} className="glass-card p-4 flex gap-3">
                <span className="text-2xl leading-none mt-0.5" aria-hidden="true">{entry.mood}</span>
                <div className="flex-1 min-w-0">
                  {entry.prompt && <span className="chip chip-on inline-block px-2.5 py-0.5 text-[11px] mb-1.5">{entry.prompt}</span>}
                  <p className="font-card text-lg text-foreground whitespace-pre-wrap break-words">{entry.body}</p>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {entry.user_id === userId ? 'You' : entry.author_name || 'Your partner'} ·{' '}
                    {new Date(entry.created_at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                  </p>
                </div>
                {entry.user_id === userId && (
                  <button
                    type="button"
                    aria-label="Delete entry"
                    onClick={() => window.confirm('Delete this entry?') && remove.mutate(entry.id)}
                    className="press w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </article>
            ))}
          </section>
        ))
      )}
    </div>
  );
};

export default Diary;
