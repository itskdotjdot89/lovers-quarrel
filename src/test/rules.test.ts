import { describe, expect, it } from 'vitest';
import { DAILY } from '@/data/daily';
import { DES } from '@/data/desire';
import { IDEAS } from '@/data/dates';
import { computeStreak, dailyCardFor, dailyStatus, dayOfYear, hoursLeftToday } from '@/lib/daily';
import { desireItemsFor, mutualMatches } from '@/lib/desire';
import { matchIdeas } from '@/lib/dateIdeas';
import { isLevelLocked, levelForTurn, playableLevel, pickPrompt } from '@/lib/truthOrDare';
import { computeRoundStats } from '@/lib/roundRecap';

describe('Daily Card', () => {
  it('rotates through the list by day of year', () => {
    expect(DAILY).toHaveLength(21);
    expect(dayOfYear(new Date(2025, 0, 1))).toBe(1);
    expect(dailyCardFor(new Date(2025, 0, 1))).toBe(DAILY[1]);
    expect(dailyCardFor(new Date(2025, 0, 2))).toBe(DAILY[2]);
    // 21 days later the same card comes back
    expect(dailyCardFor(new Date(2025, 0, 22))).toBe(DAILY[1]);
  });

  it('shows the right status line', () => {
    const base = { partnerName: 'Sam', hoursLeft: 5 };
    expect(dailyStatus({ ...base, mine: false, partner: false })).toBe('Answer together · 5h left');
    expect(dailyStatus({ ...base, mine: true, partner: false })).toBe('Waiting on Sam');
    expect(dailyStatus({ ...base, mine: true, partner: true })).toBe('Both locked in · ready to reveal');
  });

  it('counts the hours left in the day', () => {
    expect(hoursLeftToday(new Date(2025, 5, 10, 19, 0))).toBe(5);
  });

  it('keeps the streak alive until a full day is missed, and remembers the best', () => {
    const days = ['2025-03-01', '2025-03-02', '2025-03-03', '2025-03-04', '2025-03-08', '2025-03-09'];
    expect(computeStreak(days, '2025-03-09')).toEqual({ current: 2, best: 4 });
    expect(computeStreak(days, '2025-03-10')).toEqual({ current: 2, best: 4 });
    expect(computeStreak(days, '2025-03-11')).toEqual({ current: 0, best: 4 });
    expect(computeStreak([], '2025-03-11')).toEqual({ current: 0, best: 0 });
  });
});

describe('Desire Match', () => {
  it('filters the list by heat level', () => {
    expect(DES).toHaveLength(24);
    expect(desireItemsFor('soft')).toHaveLength(8);
    expect(desireItemsFor('standard')).toHaveLength(16);
    expect(desireItemsFor('spicy')).toHaveLength(24);
  });

  it('reveals only what both said yes or maybe to, never a no', () => {
    const a = { d0: 'yes', d1: 'maybe', d2: 'no', d3: 'yes', d4: 'yes' } as const;
    const b = { d0: 'maybe', d1: 'yes', d2: 'yes', d3: 'no' } as const;
    expect(mutualMatches(a, b)).toEqual(['d0', 'd1']);
  });
});

describe('Truth or Dare', () => {
  it('levels up every few turns and stops at After Dark', () => {
    expect([0, 3, 4, 7, 8, 12, 40].map(levelForTurn)).toEqual([0, 0, 1, 1, 2, 3, 3]);
  });

  it('keeps levels 1-2 free and levels 3-4 for Pro', () => {
    expect([0, 1, 2, 3].map((l) => isLevelLocked(l, false))).toEqual([false, false, true, true]);
    expect([0, 1, 2, 3].map((l) => isLevelLocked(l, true))).toEqual([false, false, false, false]);
    expect(playableLevel(12, false)).toBe(1);
    expect(playableLevel(12, true)).toBe(3);
  });

  it('does not repeat a prompt until the list runs out', () => {
    expect(pickPrompt(['a', 'b'], new Set(['a']), () => 0)).toBe('b');
    expect(pickPrompt(['a', 'b'], new Set(['a', 'b']), () => 0)).toBe('a');
  });
});

describe('Date ideas', () => {
  const none = { vibes: [], budget: null, where: null, time: null };
  it('shows every curated idea with no picks', () => {
    expect(matchIdeas(IDEAS, none)).toHaveLength(12);
  });
  it('treats budget as a ceiling and respects where and time', () => {
    const free = matchIdeas(IDEAS, { ...none, budget: 'Free' });
    expect(free.map((i) => i.title)).toEqual([
      'Blanket fort movie marathon',
      'Free museum and coffee walk',
      'Slow dance and dessert night',
    ]);
    const homeHour = matchIdeas(IDEAS, { ...none, where: 'home', time: 'An hour' });
    expect(homeHour.map((i) => i.title)).toEqual(['Paint each other portraits', 'Slow dance and dessert night']);
    // "Either" ideas fit both at home and going out
    expect(matchIdeas(IDEAS, { ...none, where: 'home' }).some((i) => i.title === 'Recreate your first date')).toBe(true);
  });
  it('matches on any chosen vibe', () => {
    const spicy = matchIdeas(IDEAS, { ...none, vibes: ['Spicy'] });
    expect(spicy.map((i) => i.title).sort()).toEqual(
      ['Roleplay strangers at a bar', 'Slow dance and dessert night', 'Spa night at home'].sort(),
    );
  });
});

describe('End of game', () => {
  it('computes the % in sync from cards both picked on', () => {
    const stats = computeRoundStats([
      { cardId: '1', question: 'q', answers: [{ name: 'A', choice: 'A', text: 'x' }, { name: 'B', choice: 'A', text: 'x' }] },
      { cardId: '2', question: 'q', answers: [{ name: 'A', choice: 'A', text: 'x' }, { name: 'B', choice: 'B', text: 'y' }] },
      { cardId: '3', question: 'q', answers: [{ name: 'A', text: 'free text' }, { name: 'B', text: 'other' }] },
      { cardId: '4', question: 'q', answers: [] },
    ]);
    expect(stats).toEqual({ syncPct: 50, matched: 1, comparable: 2, answered: 3 });
    expect(computeRoundStats([]).syncPct).toBeNull();
  });
});
