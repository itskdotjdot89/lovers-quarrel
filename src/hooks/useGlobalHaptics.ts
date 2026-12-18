import { useEffect } from 'react';
import { hapticTap } from '@/lib/haptics';

/** Light tap feedback for every button, link and tab in the app. */
export function useGlobalHaptics() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('button, a, [role="button"], [role="tab"]');
      if (el && !(el as HTMLButtonElement).disabled) hapticTap('light');
    };
    document.addEventListener('pointerdown', onDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);
}
