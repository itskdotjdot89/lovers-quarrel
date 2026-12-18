export interface RecapAnswer {
  name: string;
  /** Raw pick for this-or-that / say-sip-strip cards, used for matching. */
  choice?: string;
  text: string;
}

export interface RecapItem {
  cardId: string;
  question: string;
  deckId?: string;
  answers: RecapAnswer[];
}

export interface RoundStats {
  /** Percent of comparable cards where both picked the same; null when nothing can be compared. */
  syncPct: number | null;
  matched: number;
  comparable: number;
  answered: number;
}

export function computeRoundStats(items: RecapItem[]): RoundStats {
  let matched = 0;
  let comparable = 0;
  let answered = 0;
  for (const item of items) {
    if (item.answers.length > 0) answered++;
    if (item.answers.length === 2 && item.answers[0].choice && item.answers[1].choice) {
      comparable++;
      if (item.answers[0].choice === item.answers[1].choice) matched++;
    }
  }
  return {
    syncPct: comparable === 0 ? null : Math.round((matched / comparable) * 100),
    matched,
    comparable,
    answered,
  };
}
