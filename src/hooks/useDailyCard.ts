import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/db';
import { useCouple } from '@/hooks/useCouple';
import { loadNames } from '@/lib/names';
import { computeStreak, dailyCardFor, dailyIndexFor, dailyStatus, dayKey, hoursLeftToday } from '@/lib/daily';

const LOCAL_KEY = 'lq_daily_local';
type LocalDay = { a?: string; b?: string };

const readLocal = (): Record<string, LocalDay> => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}');
  } catch {
    return {};
  }
};

interface DailyRow {
  user_id: string;
  day: string;
  answer: string;
}

/**
 * Today's Daily Card. Linked couples answer on their own phones (answers are
 * stored in the database and stay hidden until both lock in); otherwise the
 * two of you pass one phone and the answers stay on this device.
 */
export function useDailyCard() {
  const { user, linked, partnerId, partnerName, myName } = useCouple();
  const queryClient = useQueryClient();
  const today = dayKey();
  const card = dailyCardFor();
  const remote = linked && !!user;

  const [local, setLocal] = useState<Record<string, LocalDay>>(readLocal);
  const localNames = useMemo(() => loadNames(), []);

  const remoteQuery = useQuery({
    queryKey: ['daily', user?.id ?? null, today],
    enabled: remote,
    refetchInterval: 15000,
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 200);
      const [rowsRes, lockedRes] = await Promise.all([
        db.from('daily_answers').select('user_id, day, answer').gte('day', dayKey(since)).order('day', { ascending: false }).limit(500),
        db.rpc('partner_daily_locked', { _day: today }),
      ]);
      if (rowsRes.error) throw rowsRes.error;
      if (lockedRes.error) throw lockedRes.error;
      return { rows: (rowsRes.data ?? []) as DailyRow[], partnerLocked: !!lockedRes.data };
    },
  });

  const state = useMemo(() => {
    if (remote) {
      const rows = remoteQuery.data?.rows ?? [];
      const mine = rows.find((r) => r.user_id === user!.id && r.day === today)?.answer ?? null;
      const theirs = rows.find((r) => r.user_id === partnerId && r.day === today)?.answer ?? null;
      const myDays = new Set(rows.filter((r) => r.user_id === user!.id).map((r) => r.day));
      const bothDays = rows.filter((r) => r.user_id === partnerId && myDays.has(r.day)).map((r) => r.day);
      return {
        names: [myName || 'You', partnerName || 'your partner'] as [string, string],
        answers: [mine, theirs] as [string | null, string | null],
        locked: [mine !== null, !!remoteQuery.data?.partnerLocked] as [boolean, boolean],
        bothDays,
      };
    }
    const day = local[today] ?? {};
    return {
      names: localNames,
      answers: [day.a ?? null, day.b ?? null] as [string | null, string | null],
      locked: [!!day.a, !!day.b] as [boolean, boolean],
      bothDays: Object.keys(local).filter((d) => local[d].a && local[d].b),
    };
  }, [remote, remoteQuery.data, user, partnerId, partnerName, myName, local, localNames, today]);

  const both = state.locked[0] && state.locked[1];
  const streak = computeStreak(state.bothDays, today);
  const status = dailyStatus({
    mine: state.locked[0],
    partner: state.locked[1],
    partnerName: state.names[1],
    hoursLeft: hoursLeftToday(),
  });

  /** Lock in an answer. `player` is 0 or 1 on a shared phone; always 0 (you) when linked. */
  const lockIn = useCallback(
    async (player: 0 | 1, answer: string) => {
      const text = answer.trim();
      if (!text) return;
      if (remote) {
        const { error } = await db.from('daily_answers').insert({
          user_id: user!.id,
          day: today,
          card_index: dailyIndexFor(),
          answer: text.slice(0, 2000),
        });
        if (error) throw error;
        await queryClient.invalidateQueries({ queryKey: ['daily'] });
        return;
      }
      const next = { ...readLocal() };
      next[today] = { ...next[today], [player === 0 ? 'a' : 'b']: text };
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      setLocal(next);
    },
    [remote, user, today, queryClient],
  );

  return {
    card,
    remote,
    loading: remote && remoteQuery.isLoading,
    error: remote && remoteQuery.isError,
    names: state.names,
    answers: state.answers,
    locked: state.locked,
    both,
    status,
    streak,
    lockIn,
  };
}
