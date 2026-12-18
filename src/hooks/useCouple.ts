import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '@/lib/db';
import { supabase } from '@/integrations/supabase/client';
import { useAuthUser } from '@/hooks/useAuthUser';

interface CoupleRow {
  id: string;
  user_a: string;
  user_b: string | null;
  invite_code: string;
  name_a: string | null;
  name_b: string | null;
}

async function myDisplayName(userId: string): Promise<string | null> {
  const { data } = await supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle();
  return data?.display_name ?? null;
}

/** The partner link: one person creates an invite code, the other joins with it. */
export function useCouple() {
  const { user, loading: authLoading } = useAuthUser();
  const queryClient = useQueryClient();
  const key = ['couple', user?.id ?? null];

  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    retry: false,
    queryFn: async (): Promise<CoupleRow | null> => {
      const { data, error } = await db.from('couples').select('*');
      if (error) throw error;
      const rows = (data ?? []) as CoupleRow[];
      return rows.find((r) => r.user_b) ?? rows[0] ?? null;
    },
  });

  const couple = query.data ?? null;
  const linked = !!couple?.user_b;
  const iAmA = !!couple && couple.user_a === user?.id;
  const partnerId = linked ? (iAmA ? couple!.user_b : couple!.user_a) : null;
  const partnerName = linked ? (iAmA ? couple!.name_b : couple!.name_a) || 'your partner' : null;
  const myName = couple ? (iAmA ? couple.name_a : couple.name_b) : null;

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['couple'] });

  const createInvite = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Please sign in first');
      const name = await myDisplayName(user.id);
      const { error } = await db.from('couples').insert({ user_a: user.id, name_a: name });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const join = useMutation({
    mutationFn: async (code: string) => {
      if (!user) throw new Error('Please sign in first');
      const name = await myDisplayName(user.id);
      const { error } = await db.rpc('join_couple', { _code: code, _name: name });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries(),
  });

  const unlink = useMutation({
    mutationFn: async () => {
      if (!couple) return;
      const { error } = await db.from('couples').delete().eq('id', couple.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries(),
  });

  return {
    user,
    loading: authLoading || (!!user && query.isLoading),
    /** True when the couple tables are not reachable yet. */
    unavailable: query.isError,
    couple,
    linked,
    partnerId,
    partnerName,
    myName,
    inviteCode: couple && !linked ? couple.invite_code : null,
    createInvite,
    join,
    unlink,
  };
}
