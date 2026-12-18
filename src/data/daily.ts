export type DailyDeck = 'love_drunk' | 'real_talk' | 'freaky';
export interface DailyCard {
  t: 'oe' | 'tot';
  deck: DailyDeck;
  q: string;
  a?: string;
  b?: string;
}

export const DAILY: DailyCard[] = [
  { t: 'oe', deck: 'love_drunk', q: 'What is one small thing I did recently that made you feel loved?' },
  { t: 'tot', deck: 'love_drunk', q: 'Perfect Sunday: stay in bed or go on an adventure?', a: 'Stay in bed', b: 'Go on an adventure' },
  { t: 'oe', deck: 'real_talk', q: "What's something you've never told me because you thought it was silly?" },
  { t: 'tot', deck: 'real_talk', q: 'When we argue, do you need space or closeness first?', a: 'Space', b: 'Closeness' },
  { t: 'oe', deck: 'love_drunk', q: 'Describe the moment you knew you were into me.' },
  { t: 'oe', deck: 'freaky', q: 'What is one thing you want us to try this month?' },
  { t: 'tot', deck: 'freaky', q: 'Flirty texts all day or one big surprise tonight?', a: 'Flirty texts', b: 'Big surprise' },
  { t: 'oe', deck: 'real_talk', q: 'What is a worry about our future you rarely say out loud?' },
  { t: 'oe', deck: 'love_drunk', q: 'Which memory of us would you relive tonight?' },
  { t: 'tot', deck: 'freaky', q: 'Be told you look good, or be shown?', a: 'Told', b: 'Shown' },
  { t: 'oe', deck: 'real_talk', q: 'What does a perfect apology from me sound like?' },
  { t: 'oe', deck: 'freaky', q: "What's the sexiest non-sexual thing I do?" },
  { t: 'tot', deck: 'real_talk', q: 'Trips: plan every detail or go with the flow?', a: 'Plan it', b: 'Go with the flow' },
  { t: 'oe', deck: 'love_drunk', q: 'What is one way I could make your week easier?' },
  { t: 'oe', deck: 'freaky', q: "What's a fantasy you'd want to talk about, even if we never do it?" },
  { t: 'tot', deck: 'love_drunk', q: 'Slow dance in the kitchen or dinner somewhere fancy?', a: 'Kitchen slow dance', b: 'Fancy dinner' },
  { t: 'oe', deck: 'real_talk', q: 'When do you feel most like yourself with me?' },
  { t: 'tot', deck: 'love_drunk', q: "When you're stressed: words of comfort or a long hug?", a: 'Words', b: 'A long hug' },
  { t: 'oe', deck: 'love_drunk', q: 'What is one habit of mine you secretly love?' },
  { t: 'oe', deck: 'real_talk', q: 'What is something you want more of from me, honestly?' },
  { t: 'tot', deck: 'freaky', q: 'Lights low and slow, or lights on and bold?', a: 'Low and slow', b: 'On and bold' },
];
