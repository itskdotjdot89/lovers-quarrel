import { db } from '@/lib/db';
import { supabase } from '@/integrations/supabase/client';

export interface HistoryEntry {
  cardId: string;
  deckId?: string;
  subtype?: string;
  question: string;
  answer: string;
  playerName?: string;
}

/** Save an answer for the Couple Report. Best-effort: play never waits on it. */
export async function saveAnswer(entry: HistoryEntry) {
  try {
    if (!entry.answer?.trim()) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    const { error } = await db.from('answer_history').insert({
      user_id: session.user.id,
      card_id: entry.cardId,
      deck_id: entry.deckId ?? null,
      subtype: entry.subtype ?? null,
      question: entry.question.slice(0, 1000),
      answer: entry.answer.slice(0, 4000),
      player_name: entry.playerName ?? null,
    });
    if (error) console.warn('[history] could not save answer:', error.message);
  } catch (e) {
    console.warn('[history] could not save answer', e);
  }
}
