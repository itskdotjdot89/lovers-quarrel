import { LV } from '@/data/truthOrDare';

/** The heat meter climbs one level every few turns. */
export const TURNS_PER_LEVEL = 4;
/** Levels 1-2 (index 0-1) are free; levels 3-4 need Pro. */
export const FREE_MAX_LEVEL = 1;

export const levelForTurn = (turn: number) => Math.min(LV.length - 1, Math.floor(turn / TURNS_PER_LEVEL));

export const isLevelLocked = (level: number, isPro: boolean) => !isPro && level > FREE_MAX_LEVEL;

/** The level actually played: free players stay on the highest free level. */
export const playableLevel = (turn: number, isPro: boolean) => {
  const level = levelForTurn(turn);
  return isLevelLocked(level, isPro) ? FREE_MAX_LEVEL : level;
};

/** Pick a prompt not used yet; start over once the list is exhausted. */
export function pickPrompt(list: string[], used: Set<string>, rand: () => number = Math.random): string {
  const fresh = list.filter((p) => !used.has(p));
  const pool = fresh.length > 0 ? fresh : list;
  return pool[Math.floor(rand() * pool.length)];
}
