import { supabase } from '@/integrations/supabase/client';
import { loadAnalysisConfig } from '@/lib/aiAnalysisConfig';
import type { RecapItem } from '@/lib/roundRecap';

export interface CoachSection {
  heading: string;
  body: string;
}

export interface CoachResult {
  /** One-word tag line */
  tag: string;
  /** 2-4 themes */
  themes: string[];
  sections: CoachSection[];
  /** One suggestion, shown after "Try this:" */
  tryThis: string;
}

async function invokeCoach(body: Record<string, unknown>): Promise<CoachResult> {
  const { data, error } = await supabase.functions.invoke('ai-coach', {
    body: { ...body, depth: loadAnalysisConfig().depth },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as CoachResult;
}

export const requestRoundInsight = (items: RecapItem[], deckId?: string) =>
  invokeCoach({ mode: 'round', deckId, items: items.slice(0, 30) });

export const requestCoupleReport = () => invokeCoach({ mode: 'report' });
