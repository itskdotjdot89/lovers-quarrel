import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, User, Loader2, RotateCcw, Crown, Settings2, X, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { useSubscription } from '@/contexts/SubscriptionContext';
import { useRevenueCat } from '@/hooks/useRevenueCat';
import { Capacitor } from '@capacitor/core';
import { Skeleton } from '@/components/ui/skeleton';

const featureKeys = ['allDecks', 'unlimitedAI', 'soloDateNight', 'longDistance', 'favoritesCustom', 'newCards'];

const Pricing = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState(false);
  const fromOnboarding = searchParams.get('from') === 'onboarding';
  
  const { checkSubscription, isPremium: isAlreadyPremium } = useSubscription();
  const { 
    isNative, 
    isLoading: rcLoading, 
    offerings, 
    currentPrice,
    trialDuration,
    isPremium: rcPremium,
    isTrialing,
    purchase, 
    restore,
    showCustomerCenter,
  } = useRevenueCat();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (!user) {
        navigate('/auth');
      }
    });
  }, [navigate]);

  const handleBack = () => {
    if (fromOnboarding) {
      navigate('/auth?from=onboarding');
    } else {
      navigate('/home');
    }
  };

  const handleSubscribe = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    setLoading(true);

    try {
      // On native iOS, use RevenueCat direct purchase (shows Apple's native purchase sheet)
      if (isNative) {
        if (offerings.length > 0) {
          const success = await purchase(offerings[0]);
          if (success) {
            await checkSubscription();
            toast({
              title: t('pricing.welcomePremium'),
              description: t('pricing.subscriptionActive')
            });
            navigate('/home');
          }
        } else {
          toast({
            variant: 'destructive',
            title: t('common.error'),
            description: t('pricing.noOptions')
          });
        }
        return;
      }

      // On web, use Stripe
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { price_id: 'price_1STYUuLisf4T9XH8vUJvgxrt' }
      });

      if (error) throw error;

      if (data?.url) {
        if (fromOnboarding) {
          window.location.href = data.url;
          localStorage.setItem('lq_trial_started', 'true');
        } else {
          window.open(data.url, '_blank');
        }
        
        toast({
          title: t('pricing.redirecting'),
          description: t('pricing.redirectingDesc')
        });
      }
    } catch (error: unknown) {
      console.error('Checkout error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to create checkout session';
      toast({
        variant: 'destructive',
        title: t('common.error'),
        description: errorMessage
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle Customer Center for managing subscription
  const handleManageSubscription = async () => {
    if (isNative) {
      setLoading(true);
      try {
        const success = await showCustomerCenter();
        if (!success) {
          // Fallback: navigate to settings
          navigate('/manage-subscription');
        }
      } catch (error) {
        console.error('Customer Center error:', error);
        navigate('/manage-subscription');
      } finally {
        setLoading(false);
      }
    } else {
      navigate('/manage-subscription');
    }
  };

  const handleRestore = async () => {
    setLoading(true);
    try {
      const success = await restore();
      if (success) {
        await checkSubscription();
        toast({
          title: t('pricing.purchasesRestored'),
          description: t('pricing.purchasesRestoredDesc')
        });
        navigate('/home');
      } else {
        toast({
          variant: 'destructive',
          title: t('pricing.noPurchases'),
          description: t('pricing.noPurchasesDesc')
        });
      }
    } catch (error) {
      console.error('Restore error:', error);
      toast({
        variant: 'destructive',
        title: t('pricing.restoreFailed'),
        description: t('pricing.restoreFailedDesc')
      });
    } finally {
      setLoading(false);
    }
  };

  // Get display price - use RevenueCat price on native, fallback to $4.99
  const displayPrice = currentPrice || '$4.99';
  const displayTrialDuration = trialDuration || '7 days';
  const isPageLoading = rcLoading && isNative;
  const userIsPremium = isAlreadyPremium || rcPremium;

  // If user is already premium, show management option
  if (userIsPremium && !isPageLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-primary/5 p-4 py-16">
        <div className="max-w-md mx-auto">
          {/* Back Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/home')}
            className="mb-4"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="text-center">
            <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-6">
              <Crown className="h-12 w-12 text-primary" />
            </div>
            <h1 className="text-3xl font-bold mb-4">{t('pricing.youArePremium')}</h1>
            <p className="text-muted-foreground mb-2">
              {isTrialing 
                ? t('pricing.trialPeriod')
                : t('pricing.thankYouPremium')
              }
            </p>
            <p className="text-sm text-muted-foreground mb-8">
              {t('pricing.unlimitedAccess')}
            </p>
            
            <div className="space-y-3">
              <Button 
                onClick={handleManageSubscription}
                variant="outline"
                className="w-full"
                disabled={loading}
              >
                <Settings2 className="w-4 h-4 mr-2" />
                {t('settings.manageSubscription')}
              </Button>
              
              <Button 
                onClick={() => navigate('/home')}
                className="w-full"
              >
                {t('pricing.startPlayingBtn')}
              </Button>
            </div>
            
            <div className="flex justify-center gap-4 mt-8 text-sm">
              <Link to="/terms" className="text-primary hover:underline">{t('auth.terms')}</Link>
              <span className="text-muted-foreground">•</span>
              <Link to="/privacy" className="text-primary hover:underline">{t('auth.privacy')}</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background/95 to-primary/5 p-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Back/Close Button */}
        <div className="flex justify-start mb-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBack}
          >
            {fromOnboarding ? <ArrowLeft className="h-5 w-5" /> : <X className="h-5 w-5" />}
          </Button>
        </div>

        <div className="text-center mb-8">
          {fromOnboarding && (
            <p className="text-sm text-muted-foreground mb-4">{t('pricing.step2of3')}</p>
          )}
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            {t('pricing.chooseYourPlan')}
          </h1>
          <p className="text-muted-foreground text-lg mb-6">
            {t('pricing.startTrial')}
          </p>
        </div>

        <div className="max-w-md mx-auto">
          <Card className="relative transition-all hover:shadow-lg">
            <CardHeader>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <User className="h-6 w-6" />
                </div>
                <CardTitle className="text-2xl">{t('pricing.premium')}</CardTitle>
              </div>
              <CardDescription>{t('pricing.unlockEverything')}</CardDescription>
              
              <div className="mt-4">
                <div className="flex items-baseline gap-1">
                  {isPageLoading ? (
                    <Skeleton className="h-12 w-32" />
                  ) : (
                    <>
                      <span className="text-5xl font-bold text-foreground">{displayPrice}</span>
                      <span className="text-lg text-foreground/80">{t('pricing.perMonth')}</span>
                    </>
                  )}
                </div>
                <p className="text-xs text-muted-foreground/70 mt-2">
                  {t('pricing.includesTrial')}
                </p>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <Button
                className="w-full text-base py-6"
                onClick={handleSubscribe}
                disabled={loading || isPageLoading}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('common.loading')}
                  </>
                ) : (
                  t('pricing.subscribe', { price: displayPrice })
                )}
              </Button>

              {isNative && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleRestore}
                  disabled={loading}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  {t('pricing.restorePurchases')}
                </Button>
              )}

              <div className="space-y-3">
                {featureKeys.map((key) => (
                  <div key={key} className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm">{t(`pricing.features.${key}`)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* App Store Compliance Text */}
        <div className="text-center mt-8 text-xs text-muted-foreground max-w-md mx-auto space-y-3">
          {isNative && (
            <p className="text-[10px] leading-relaxed">
              {t('pricing.appleDisclosure', { price: displayPrice })}
            </p>
          )}
          <p className="text-[11px]">{t('pricing.cancelDisclosure', { price: displayPrice })}</p>
          <div className="flex justify-center gap-4 mt-4">
            <Link to="/terms" className="text-primary hover:underline">
              {t('pricing.termsOfUse')}
            </Link>
            <span>•</span>
            <Link to="/privacy" className="text-primary hover:underline">
              {t('onboarding.privacyPolicy')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
