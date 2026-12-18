import { DES, DesireItem } from '@/data/desire';
import { SpiceLevel } from '@/types/game';

export type DesireAnswer = 'yes' | 'maybe' | 'no';

export const HEAT_MAX: Record<SpiceLevel, 1 | 2 | 3> = { soft: 1, standard: 2, spicy: 3 };

/** Items at or below the chosen heat level. */
export const desireItemsFor = (level: SpiceLevel): DesireItem[] => DES.filter((d) => d.h <= HEAT_MAX[level]);

const open = (a: DesireAnswer | undefined) => a === 'yes' || a === 'maybe';

/**
 * Only items BOTH partners said yes or maybe to. A "no" from either side is
 * never part of the result, so it is never revealed.
 */
export function mutualMatches(
  a: Record<string, DesireAnswer | undefined>,
  b: Record<string, DesireAnswer | undefined>,
): string[] {
  return Object.keys(a).filter((id) => open(a[id]) && open(b[id]));
}
