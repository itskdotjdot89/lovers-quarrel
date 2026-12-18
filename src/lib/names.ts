const KEY = 'lq_partner_names';

export const DEFAULT_NAMES: [string, string] = ['Player 1', 'Player 2'];

export function loadNames(): [string, string] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === 2 && parsed.every((n) => typeof n === 'string' && n.trim())) {
        return [parsed[0], parsed[1]];
      }
    }
  } catch {
    /* fall through to defaults */
  }
  return DEFAULT_NAMES;
}

export function hasNames(): boolean {
  return localStorage.getItem(KEY) !== null;
}

export function saveNames(a: string, b: string) {
  localStorage.setItem(KEY, JSON.stringify([a.trim() || DEFAULT_NAMES[0], b.trim() || DEFAULT_NAMES[1]]));
}
