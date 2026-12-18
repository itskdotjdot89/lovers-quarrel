import { DAILY, DailyCard } from '@/data/daily';

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar day as YYYY-MM-DD. */
export const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 1 for January 1st. */
export const dayOfYear = (d: Date = new Date()) =>
  Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000);

/** One card per day, rotating through the list by day of year. */
export const dailyIndexFor = (d: Date = new Date()) => dayOfYear(d) % DAILY.length;
export const dailyCardFor = (d: Date = new Date()): DailyCard => DAILY[dailyIndexFor(d)];

export const hoursLeftToday = (now: Date = new Date()) => {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1, Math.ceil((end.getTime() - now.getTime()) / 3600000));
};

export function dailyStatus(opts: { mine: boolean; partner: boolean; partnerName: string; hoursLeft: number }): string {
  const { mine, partner, partnerName, hoursLeft } = opts;
  if (mine && partner) return 'Both locked in · ready to reveal';
  if (mine) return `Waiting on ${partnerName}`;
  if (partner) return `${partnerName} locked in · your turn`;
  return `Answer together · ${hoursLeft}h left`;
}

const toDayNumber = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};

/**
 * Streak over the days BOTH partners answered. The current streak stays alive
 * through today: it counts back from today, or from yesterday when today's
 * card is not finished yet.
 */
export function computeStreak(days: string[], today: string): { current: number; best: number } {
  const nums = Array.from(new Set(days.map(toDayNumber))).sort((a, b) => a - b);
  if (nums.length === 0) return { current: 0, best: 0 };
  const set = new Set(nums);

  let best = 1;
  let run = 1;
  for (let i = 1; i < nums.length; i++) {
    run = nums[i] === nums[i - 1] + 1 ? run + 1 : 1;
    if (run > best) best = run;
  }

  const t = toDayNumber(today);
  let cursor = set.has(t) ? t : set.has(t - 1) ? t - 1 : null;
  let current = 0;
  while (cursor !== null && set.has(cursor)) {
    current++;
    cursor--;
  }
  return { current, best };
}
