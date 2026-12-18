import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/**
 * Same client, without the generated table types. Used for the couple tables
 * (couples, daily_answers, desire_answers, answer_history, diary_entries,
 * album_photos, saved_date_ideas) until the generated types include them.
 */
export const db = supabase as unknown as SupabaseClient;

export const ALBUM_BUCKET = 'couple-album';
