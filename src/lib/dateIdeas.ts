import { BUD, DateIdea } from '@/data/dates';

export interface DateFilters {
  vibes: string[];
  budget: string | null;
  where: string | null; // 'home' | 'out' | 'either'
  time: string | null; // label, e.g. 'An evening'
}

/** Curated ideas that fit the picks, best vibe overlap first. Budget is a ceiling. */
export function matchIdeas(ideas: DateIdea[], f: DateFilters): DateIdea[] {
  const maxBudget = f.budget ? BUD.indexOf(f.budget) : -1;
  return ideas
    .filter((i) => {
      if (maxBudget >= 0 && BUD.indexOf(i.cost) > maxBudget) return false;
      if (f.where && f.where !== 'either' && i.where !== 'either' && i.where !== f.where) return false;
      if (f.time && i.dur !== f.time) return false;
      if (f.vibes.length > 0 && !i.v.some((v) => f.vibes.includes(v))) return false;
      return true;
    })
    .map((i) => ({ i, score: i.v.filter((v) => f.vibes.includes(v)).length }))
    .sort((x, y) => y.score - x.score)
    .map((x) => x.i);
}
