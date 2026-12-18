import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Flame, Layers, Loader2, RotateCcw, Snowflake, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { useRevenueCat } from '@/hooks/useRevenueCat';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useAuthUser } from '@/hooks/useAuthUser';
import { hapticSuccess } from '@/lib/haptics';

interface PaywallOverlayProps {
  onClose?: () => void;
  /** Cards explored so far, when the paywall follows a play session. */
  cardsViewed?: number;
  /** Label for the secondary button. */
  dismissLabel?: string;
}

const FEATURES = [
  { icon: Layers, title: 'All 4 decks', detail: '600+ cards' },
  { icon: Flame, title: 'Desire Match', detail: 'Find what you both want' },
  { icon: Sparkles, title: 'Unlimited AI coach', detail: 'Insights and your Couple Report' },
  { icon: Snowflake, title: 'A new pack every month', detail: 'Winter Nights is out now' },
];

/**
 * Paywall. Price, trial length and the package come from RevenueCat (the
 * existing offering); nothing here hard-codes a price. On the web the button
 * leads to the plans page, which runs the existing checkout.
 */
const PaywallOverlay = ({ onClose, cardsViewed, dismissLabel = 'Not now, keep the free Daily Card' }: PaywallOverlayProps) => {
  const navigate = useNavigate();
  const { user } = useAuthUser();
  const { checkSubscription } = useSubscription();
  const { isNative, isLoading: rcLoading, offerings, currentPrice, trialDuration, purchase, restore } = useRevenueCat();
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);

  const pkg = offerings[0];
  const hasStorePrice = isNative && !!pkg && !!currentPrice;

  const ctaLabel = hasStorePrice
    ? trialDuration
      ? `Try ${trialDuration} free, then ${currentPrice}/month`
      : `Subscribe for ${currentPrice}/month`
    : isNative && rcLoading
      ? 'Loading plans…'
      : 'See plans & start free trial';

  const handleSubscribe = async () => {
    if (!user) {
      navigate('/auth?from=onboarding');
      return;
    }
    if (!hasStorePrice) {
      navigate('/pricing');
      return;
    }
    setBusy('buy');
    try {
      const success = await purchase(pkg);
      if (success) {
        await checkSubscription();
        hapticSuccess();
        toast.success('Welcome to Premium! Your subscription is now active.');
        onClose?.();
      }
    } finally {
      setBusy(null);
    }
  };

  const handleRestore = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setBusy('restore');
    try {
      const restored = isNative ? await restore() : false;
      await checkSubscription();
      if (restored) {
        toast.success('Purchases restored.');
        onClose?.();
      } else if (isNative) {
        toast.error('No previous purchases were found to restore.');
      } else {
        toast.info('We re-checked your account for an active subscription.');
      }
    } catch (error) {
      console.error('Restore error:', error);
      toast.error('Unable to restore purchases. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Lovers' Quarrel Premium">
      <div className="absolute inset-0 bg-background/95 backdrop-blur-md" />
      <div className="relative min-h-full flex items-center justify-center p-4 pt-safe pb-safe">
        <div className="relative glass-card w-full max-w-md p-6 animate-scale-in">
          {onClose && (
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="press absolute top-3 right-3 p-2 rounded-full text-muted-foreground hover:text-foreground"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex justify-center mb-4">
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-crimson-vivid/40 to-crimson-deep/20 flex items-center justify-center">
              <Crown className="w-8 h-8 text-crimson-glow" />
              <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-gold animate-pulse" />
            </div>
          </div>

          <h2 className="font-display text-2xl text-center text-foreground mb-2">Loved that? There is so much more.</h2>
          <p className="text-center text-sm text-crimson-soft font-medium mb-1">Unlock everything</p>
          {typeof cardsViewed === 'number' && cardsViewed > 0 && (
            <p className="text-center text-xs text-muted-foreground mb-1">
              You've explored {cardsViewed} cards together.
            </p>
          )}

          <ul className="space-y-2.5 my-5">
            {FEATURES.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex items-center gap-3 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                <span className="w-9 h-9 rounded-lg bg-crimson-vivid/20 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-crimson-glow" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">{title}</span>
                  <span className="block text-xs text-muted-foreground">{detail}</span>
                </span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={handleSubscribe}
            disabled={busy !== null || (isNative && rcLoading)}
            className="press btn-crimson w-full min-h-14 rounded-2xl px-4 text-base font-semibold flex items-center justify-center gap-2"
          >
            {busy === 'buy' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Crown className="w-5 h-5" />}
            {ctaLabel}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-muted-foreground mt-3">
            {hasStorePrice
              ? `Auto-renewing subscription. ${trialDuration ? `After the ${trialDuration} free trial, ` : ''}${currentPrice}/month, charged to your Apple ID. Cancel anytime in your App Store account settings, at least 24 hours before renewal.`
              : 'Auto-renewing subscription. The price and free trial are shown on the next screen before you confirm. Cancel anytime.'}
          </p>

          <div className="mt-4 space-y-1">
            {onClose && (
              <button type="button" onClick={onClose} className="press w-full py-2.5 text-sm text-foreground/90">
                {dismissLabel}
              </button>
            )}
            <button
              type="button"
              onClick={handleRestore}
              disabled={busy !== null}
              className="press w-full py-2 text-sm text-muted-foreground flex items-center justify-center gap-2"
            >
              {busy === 'restore' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
              Restore Purchases
            </button>
          </div>

          <div className="flex justify-center gap-3 mt-3 text-[11px] text-muted-foreground">
            <Link to="/terms" className="underline underline-offset-2">Terms of Use</Link>
            <span>•</span>
            <Link to="/privacy" className="underline underline-offset-2">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaywallOverlay;
