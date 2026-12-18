export interface DesireItem {
  id: string;
  t: string;
  /** Heat 1-3 */
  h: 1 | 2 | 3;
}

const RAW: [string, 1 | 2 | 3][] = [
  ['Give each other a slow massage with oil', 1],
  ['Shower or bath together', 1],
  ['A candlelit night with no phones', 1],
  ['Slow dance, then see where it goes', 1],
  ['Flirty texts all day before a date', 1],
  ['Kiss somewhere unexpected in public', 1],
  ['Write each other a love letter to read aloud', 1],
  ['A lazy morning in bed with no plans', 1],
  ['Leave the lights on', 2],
  ['Blindfold one of us', 2],
  ['Roleplay meeting as strangers at a bar', 2],
  ['Watch something steamy together', 2],
  ['Try a new room in the house', 2],
  ['More dirty talk', 2],
  ['Book a hotel night just for us', 2],
  ['A strip tease for each other', 2],
  ['Light restraints, like a tie or scarf', 3],
  ['Bring a toy into the bedroom', 3],
  ['One of us takes full control for a night', 3],
  ['Pick a new position to try', 3],
  ['A quickie somewhere a little risky', 3],
  ['Ice and warm wax play', 3],
  ['Act out a fantasy one of us writes down', 3],
  ['Send each other a private voice note', 3],
];

export const DES: DesireItem[] = RAW.map(([t, h], i) => ({ id: 'd' + i, t, h }));
