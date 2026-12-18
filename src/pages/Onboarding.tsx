import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import WelcomeCarousel from '@/components/Onboarding/WelcomeCarousel';
import TasteRound from '@/components/Onboarding/TasteRound';
import AgeGate from '@/components/AgeGate';
import AppBackground from '@/components/app/AppBackground';
import PaywallOverlay from '@/components/PaywallOverlay';
import { saveNames } from '@/lib/names';
import loversQuarrelLogo from '@/assets/lovers-quarrel-logo.png';

type OnboardingStep = 'welcome' | 'age-gate' | 'names' | 'taste' | 'paywall';

/** First run: welcome slides, 18+ gate, both names, a free 3-card taste, then the paywall. */
const Onboarding = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [nameA, setNameA] = useState('');
  const [nameB, setNameB] = useState('');

  const finish = () => {
    localStorage.setItem('lq_onboarding_completed', 'true');
    navigate('/home');
  };

  if (step === 'welcome') return <WelcomeCarousel onComplete={() => setStep('age-gate')} />;
  if (step === 'age-gate') {
    return (
      <AgeGate
        onAccept={() => {
          localStorage.setItem('lq_age_verified', 'true');
          setStep('names');
        }}
      />
    );
  }

  const names: [string, string] = [nameA.trim() || 'Player 1', nameB.trim() || 'Player 2'];

  return (
    <div className="relative min-h-screen">
      <AppBackground />
      <div className="relative max-w-md mx-auto px-5 pt-safe pb-safe min-h-screen flex flex-col">
        {step === 'names' && (
          <form
            className="flex-1 flex flex-col justify-center gap-6 page-enter"
            onSubmit={(e) => {
              e.preventDefault();
              saveNames(names[0], names[1]);
              setStep('taste');
            }}
          >
            <div className="text-center space-y-3">
              <img src={loversQuarrelLogo} alt="Lovers' Quarrel" className="w-28 h-auto mx-auto logo-glow" />
              <h1 className="font-display text-3xl text-foreground">Who's playing?</h1>
              <p className="text-sm text-muted-foreground">We'll use your names on the cards.</p>
            </div>
            <div className="glass-card p-5 space-y-4">
              <div>
                <label htmlFor="name-a" className="text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">Your name</label>
                <input id="name-a" value={nameA} onChange={(e) => setNameA(e.target.value)} maxLength={24} autoComplete="given-name" placeholder="You"
                  className="w-full h-12 rounded-xl bg-black/30 border border-white/10 px-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-crimson-vivid/60" />
              </div>
              <div>
                <label htmlFor="name-b" className="text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">Your partner's name</label>
                <input id="name-b" value={nameB} onChange={(e) => setNameB(e.target.value)} maxLength={24} placeholder="Your partner"
                  className="w-full h-12 rounded-xl bg-black/30 border border-white/10 px-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-crimson-vivid/60" />
              </div>
            </div>
            <button type="submit" className="press btn-crimson w-full h-14 rounded-2xl text-lg font-semibold flex items-center justify-center gap-2">
              Try 3 free cards <ArrowRight className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => navigate('/auth?from=onboarding')} className="press text-sm text-muted-foreground underline underline-offset-4">
              {t('onboarding.alreadyHaveAccount')}
            </button>
          </form>
        )}

        {step === 'taste' && <TasteRound names={names} onDone={() => setStep('paywall')} />}

        {step === 'paywall' && <PaywallOverlay onClose={finish} />}
      </div>
    </div>
  );
};

export default Onboarding;
