import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import PaywallOverlay from '@/components/PaywallOverlay';
import { useSubscription } from '@/contexts/SubscriptionContext';

interface PaywallContextType {
  openPaywall: () => void;
  /** Runs the action for Pro members; shows the paywall otherwise. Returns whether it ran. */
  requirePro: (action?: () => void) => boolean;
  isPremium: boolean;
}

const PaywallContext = createContext<PaywallContextType | undefined>(undefined);

export const PaywallProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const { isPremium } = useSubscription();

  const openPaywall = useCallback(() => setOpen(true), []);
  const requirePro = useCallback(
    (action?: () => void) => {
      if (isPremium) {
        action?.();
        return true;
      }
      setOpen(true);
      return false;
    },
    [isPremium],
  );

  const value = useMemo(() => ({ openPaywall, requirePro, isPremium }), [openPaywall, requirePro, isPremium]);

  return (
    <PaywallContext.Provider value={value}>
      {children}
      {open && <PaywallOverlay onClose={() => setOpen(false)} dismissLabel="Not now" />}
    </PaywallContext.Provider>
  );
};

export const usePaywall = () => {
  const ctx = useContext(PaywallContext);
  if (!ctx) throw new Error('usePaywall must be used within a PaywallProvider');
  return ctx;
};
