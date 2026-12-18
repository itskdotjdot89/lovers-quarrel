import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Crown, FileHeart, Flame, Heart, LogIn, Play, Snowflake, Sparkles, Users, Zap } from 'lucide-react';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { usePaywall } from '@/contexts/PaywallContext';
import { useToast } from '@/hooks/use-toast';
import { useAuthUser } from '@/hooks/useAuthUser';
import { useDailyCard } from '@/hooks/useDailyCard';
import { cn } from '@/lib/utils';
import loversQuarrelLogo from '@/assets/lovers-quarrel-logo.png';

const Home = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { user } = useAuthUser();
  const { subscribed, checkSubscription } = useSubscription();
  const { requirePro } = usePaywall();
  const daily = useDailyCard();

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      toast({ title: t('home.welcomePremium'), description: t('home.premiumActive') });
      checkSubscription();
      window.history.replaceState({}, '', '/home');
    }
  }, [searchParams, toast, checkSubscription, t]);

  const tiles = [
    { label: 'Truth or Dare', sub: '4 levels of heat', icon: Zap, pro: false, go: () => navigate('/truth-or-dare') },
    { label: 'Desire Match', sub: 'Only mutual yeses show', icon: Flame, pro: true, go: () => requirePro(() => navigate('/desire')) },
    { label: 'Couple Report', sub: 'Your AI coach', icon: FileHeart, pro: true, go: () => requirePro(() => navigate('/report')) },
    { label: t('home.favorites'), sub: t('home.savedCards'), icon: Heart, pro: false, go: () => navigate('/favorites') },
    { label: t('home.friends'), sub: t('home.yourCircle'), icon: Users, pro: false, go: () => navigate('/friends') },
    { label: 'Winter Nights', sub: 'New December pack', icon: Snowflake, pro: true, isNew: true, go: () => requirePro(() => navigate('/decks')) },
  ];

  return (
    <div className="space-y-5">
      <header className="relative text-center pt-2">
        {!user && (
          <button
            type="button"
            onClick={() => navigate('/auth')}
            aria-label={t('auth.signIn', 'Sign in')}
            className="press btn-ghost-glass absolute right-0 top-2 h-10 px-3 rounded-full flex items-center gap-1.5 text-sm"
          >
            <LogIn className="w-4 h-4" /> {t('auth.signIn', 'Sign in')}
          </button>
        )}
        <img src={loversQuarrelLogo} alt="Lovers' Quarrel" className="w-36 h-auto mx-auto mb-2 logo-glow float" />
        <p className="font-card text-lg text-muted-foreground">{t('home.tagline')}</p>
      </header>

      {/* Daily Card */}
      <button type="button" onClick={() => navigate('/daily')} className="press glass-card w-full p-5 text-left relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-crimson-glow/60 to-transparent shimmer" />
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] uppercase tracking-[0.2em] text-crimson-soft">Daily Card · Free</span>
          <span className="flex items-center gap-1.5 text-sm">
            <Flame className={cn('w-4 h-4 text-gold', daily.streak.current > 0 && 'flame-flicker')} fill="currentColor" />
            <span className="font-semibold text-foreground">{daily.streak.current}</span>
            <span className="text-[11px] text-muted-foreground">best {daily.streak.best}</span>
          </span>
        </div>
        <p className="font-card text-xl leading-snug text-foreground mb-3">{daily.card.q}</p>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">{daily.status}</span>
          <ChevronRight className="w-5 h-5 text-crimson-glow" />
        </div>
      </button>

      {/* Play */}
      <button
        type="button"
        onClick={() => navigate('/decks')}
        className="press btn-crimson w-full h-20 rounded-2xl flex items-center justify-center gap-3"
      >
        <Play className="w-7 h-7" fill="currentColor" />
        <span className="font-display text-2xl">{t('home.playNow')}</span>
        <ChevronRight className="w-5 h-5 opacity-70" />
      </button>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map(({ label, sub, icon: Icon, pro, isNew, go }) => (
          <button key={label} type="button" onClick={go} className="press glass-card p-4 text-left relative">
            <div className="flex items-center justify-between mb-3">
              <span className="w-10 h-10 rounded-xl bg-crimson-vivid/20 flex items-center justify-center">
                <Icon className="w-5 h-5 text-crimson-glow" />
              </span>
              {isNew ? (
                <span className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-teal/20 text-teal">NEW</span>
              ) : pro && !subscribed ? (
                <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full bg-gold/15 text-gold">
                  <Crown className="w-3 h-3" /> PRO
                </span>
              ) : null}
            </div>
            <p className="font-display text-base text-foreground leading-tight">{label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
          </button>
        ))}
      </div>

      {!subscribed && (
        <button type="button" onClick={() => requirePro()} className="press glass-card w-full p-4 flex items-center gap-3 text-left">
          <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-crimson-vivid/40 to-purple/20 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-crimson-glow" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-display text-base text-foreground">{t('home.aiInsights')}</span>
            <span className="block text-xs text-muted-foreground">{t('home.aiInsightsDesc')}</span>
          </span>
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        </button>
      )}

      <p className="text-center text-xs text-muted-foreground pt-1">{t('home.footer')}</p>
    </div>
  );
};

export default Home;
