import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

type Strength = 'light' | 'medium' | 'heavy';

const STYLE: Record<Strength, ImpactStyle> = {
  light: ImpactStyle.Light,
  medium: ImpactStyle.Medium,
  heavy: ImpactStyle.Heavy,
};
const WEB_MS: Record<Strength, number> = { light: 8, medium: 16, heavy: 28 };

const webVibrate = (pattern: number | number[]) => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    /* vibration is best-effort */
  }
};

/** Tap feedback: Capacitor Haptics on device, navigator.vibrate on the web. */
export const hapticTap = (strength: Strength = 'light') => {
  if (Capacitor.isNativePlatform()) {
    Haptics.impact({ style: STYLE[strength] }).catch(() => webVibrate(WEB_MS[strength]));
  } else {
    webVibrate(WEB_MS[strength]);
  }
};

export const hapticSuccess = () => {
  if (Capacitor.isNativePlatform()) {
    Haptics.notification({ type: NotificationType.Success }).catch(() => webVibrate([12, 40, 18]));
  } else {
    webVibrate([12, 40, 18]);
  }
};
