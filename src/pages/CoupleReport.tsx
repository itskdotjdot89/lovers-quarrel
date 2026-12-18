import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, FileHeart, Loader2, Sparkles } from 'lucide-react';
import Screen from '@/components/app/Screen';
import CoachInsight from '@/components/app/CoachInsight';
import { CoachResult, requestCoupleReport } from '@/lib/coach';
import { AnalysisDepth, DEPTH_CONFIG, loadAnalysisConfig, saveAnalysisConfig } from '@/lib/aiAnalysisConfig';
import { usePaywall } from '@/contexts/PaywallContext';
import { useAuthUser } from '@/hooks/useAuthUser';
import { hapticSuccess } from '@/lib/haptics';
import { cn } from '@/lib/utils';

const CoupleReport = () => {
  const navigate = useNavigate();
  const { user } = useAuthUser();
  const { isPremium, openPaywall } = usePaywall();
  const [depth, setDepth] = useState<AnalysisDepth>(() => loadAnalysisConfig().depth);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<CoachResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const generate = async () => {
    if (!isPremium) return openPaywall();
    if (!user) return navigate('/auth');
    setLoading(true);
    setMessage(null);
    try {
      setReport(await requestCoupleReport());
      hapticSuccess();
    } catch (e) {
      console.error('Couple report error', e);
      const text = e instanceof Error ? e.message : '';
      setMessage(/rounds|answers/i.test(text) ? text : 'The report is not available right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="Couple Report" subtitle="Built from your saved answers">
      <div className="space-y-4">
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-xl bg-crimson-vivid/20 flex items-center justify-center shrink-0">
              <FileHeart className="w-5 h-5 text-crimson-glow" />
            </span>
            <p className="text-sm text-muted-foreground">
              Patterns you share, where you differ, what you value, and one growth opportunity for the month.
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Depth</p>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Report depth">
              {(['brief', 'standard', 'deep'] as AnalysisDepth[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={depth === d}
                  onClick={() => { setDepth(d); saveAnalysisConfig({ depth: d }); }}
                  className={cn('press chip py-2 text-sm !rounded-xl', depth === d && 'chip-on')}
                >
                  {d === 'deep' ? 'Deep' : DEPTH_CONFIG[d].label}
                </button>
              ))}
            </div>
          </div>
          <button type="button" onClick={generate} disabled={loading} className="press btn-crimson w-full h-12 rounded-xl font-semibold flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isPremium ? <Sparkles className="w-4 h-4" /> : <Crown className="w-4 h-4" />}
            {loading ? 'Reading your answers…' : report ? 'Refresh our report' : 'Create our report'}
          </button>
        </div>
        {message && <p className="glass-card p-4 text-sm text-center text-muted-foreground" role="status">{message}</p>}
        {report && <CoachInsight result={report} />}
      </div>
    </Screen>
  );
};

export default CoupleReport;
