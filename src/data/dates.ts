export const VIBES = ['Cozy', 'Romantic', 'Adventurous', 'Playful', 'Spicy', 'Chill', 'Creative', 'Foodie'];
export const BUD = ['Free', '$', '$$', '$$$'];
export const WHERE: [string, string][] = [['home', 'At home'], ['out', 'Going out'], ['either', 'Either']];
export const TIME: [string, string][] = [['hour', 'An hour'], ['evening', 'An evening'], ['day', 'A whole day']];

export interface DateIdea {
  title: string;
  where: string;
  cost: string;
  dur: string;
  v: string[];
  why: string;
  steps: string[];
  card?: string;
  ai?: boolean;
}

export const IDEAS: DateIdea[] = [
  { title: 'Blanket fort movie marathon', where: 'home', cost: 'Free', dur: 'An evening', v: ['Cozy', 'Playful', 'Chill'], why: 'Nostalgic, silly and very snuggly.', steps: ['Build a fort with every pillow you own', 'Each pick one movie the other has never seen', 'Rate them with a snack-based scoring system'], card: 'What movie reminds you of us?' },
  { title: 'Candlelit cook-off', where: 'home', cost: '$', dur: 'An evening', v: ['Romantic', 'Foodie', 'Playful'], why: 'Teamwork, tasting and a little competition.', steps: ['Pick a cuisine neither of you has cooked', 'Split into appetizer and dessert chefs', 'Judge blind, winner picks the next date'], card: "What's a meal that tastes like home to you?" },
  { title: 'Sunrise drive and diner breakfast', where: 'out', cost: '$', dur: 'A whole day', v: ['Adventurous', 'Romantic'], why: 'Early mornings feel like a secret world for two.', steps: ['Find the nearest hill or lookout', 'Bring a thermos and a playlist', 'Finish at a diner, order something new'], card: 'Where do you see us in five years?' },
  { title: 'Paint each other portraits', where: 'home', cost: '$', dur: 'An hour', v: ['Creative', 'Playful'], why: 'Bad art, great laughs, real eye contact.', steps: ['Set a 20 minute timer', 'Paint or sketch each other', 'Frame the worst one'], card: 'What do you see in me that I might not see?' },
  { title: 'Night picnic under the stars', where: 'out', cost: '$', dur: 'An evening', v: ['Romantic', 'Chill'], why: 'Slow, quiet and a little magical.', steps: ['Pack wine, cheese and a big blanket', 'Find a dark spot away from city lights', 'Name constellations, make up the ones you do not know'], card: 'What is a dream you have never said out loud?' },
  { title: 'Spa night at home', where: 'home', cost: '$', dur: 'An evening', v: ['Cozy', 'Spicy', 'Romantic'], why: 'Touch, warmth and zero rush.', steps: ['Dim the lights and run a bath', 'Trade 15 minute massages', 'No phones until morning'], card: 'Where do you love to be touched most?' },
  { title: 'Mystery dinner date', where: 'out', cost: '$$', dur: 'An evening', v: ['Adventurous', 'Foodie', 'Playful'], why: 'Surprise keeps the spark alive.', steps: ['One plans everything in secret', 'Give three cryptic clues during the day', 'Swap planners next time'], card: 'What was your favorite surprise ever?' },
  { title: 'Recreate your first date', where: 'either', cost: '$$', dur: 'An evening', v: ['Romantic', 'Playful'], why: 'Nostalgia with everything you know now.', steps: ['Same place or a home version of it', 'Wear something close to what you wore', 'Tell each other what you were really thinking'], card: 'What did you think of me the first time we met?' },
  { title: 'Roleplay strangers at a bar', where: 'out', cost: '$$', dur: 'An evening', v: ['Spicy', 'Playful', 'Adventurous'], why: 'New characters, same chemistry.', steps: ['Arrive separately with new backstories', 'Flirt like you just met', 'Leave together'], card: 'What is a side of you I have not met yet?' },
  { title: 'Free museum and coffee walk', where: 'out', cost: 'Free', dur: 'A whole day', v: ['Creative', 'Chill'], why: 'Easy conversation starters on every wall.', steps: ['Pick a free museum day', 'Each choose a favorite piece and explain why', 'Walk it off with coffee'], card: 'What art makes you feel something?' },
  { title: 'Slow dance and dessert night', where: 'home', cost: 'Free', dur: 'An hour', v: ['Romantic', 'Cozy', 'Spicy'], why: 'Three songs is all it takes.', steps: ['Make a playlist of songs from your relationship', 'Slow dance in the kitchen', 'Dessert, then see where it goes'], card: 'Which song feels like us?' },
  { title: 'Try a class together', where: 'out', cost: '$$$', dur: 'An evening', v: ['Adventurous', 'Creative', 'Foodie'], why: 'Being beginners together is bonding.', steps: ['Pottery, salsa, or a cooking class', 'Agree to be bad at it', 'Celebrate with a drink after'], card: 'What is something you always wanted to learn?' },
];
