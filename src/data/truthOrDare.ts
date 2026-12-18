export type TodVariant = 'inperson' | 'distance';

export const LV = [
  { n: 'Warm-up', c: '#2fc6b4', s: 'Easy, fun, getting comfortable.' },
  { n: 'Flirty', c: '#f2b33d', s: 'A little closer. A little bolder.' },
  { n: 'Intimate', c: '#ff7eb0', s: 'Things are heating up.' },
  { n: 'After Dark', c: '#ff3b55', s: 'No holding back. Pass anytime.' },
];

export const TR: string[][] = [
  ["What was your first impression of me?", "What's a song that makes you think of me?", "What's the most romantic thing anyone has ever done for you?", "What's your favorite memory of us so far?", "What's one tiny thing about me you secretly adore?", "What did you almost say on our first date but didn't?"],
  ["What's the naughtiest thought you've had about me in public?", "What's the sexiest outfit you've ever seen me in?", "Where would you most like to be kissed right now?", "What's a flirty text you almost sent me but chickened out?", "If we were locked in a room alone for an hour, what's the first thing you'd do?", "Rate my kissing out of 10. Be honest.", "What part of me do you check out when I'm not looking?", "What's the most attractive thing I do without realizing it?"],
  ["What's a fantasy about me you've never said out loud?", "What's one thing I do in bed that you secretly love?", "What's something new you're curious to try with me?", "Where's the riskiest place you've imagined us getting caught?", "What do you want me to wear for you next time?", "Describe our hottest night together in three words.", "What makes you feel most wanted by me?", "What's something you want me to do more often in bed?"],
  ["Tell me exactly what you want me to do to you tonight.", "What's your favorite way for me to touch you?", "What's a roleplay you'd love to try with me?", "What's something you've always wanted me to say in bed?", "Which of my moves do you replay in your head when we're apart?", "Tonight: would you rather be in control, or be controlled?", "What's the wildest thing you'd be up for, just once?", "What toy or prop are you curious to bring into the bedroom?"],
];

export const DA: Record<TodVariant, string[][]> = {
  inperson: [
    ["Give your partner a 30-second shoulder massage.", "Slow dance with your partner for one whole song.", "Do your best impression of your partner.", "Hold eye contact for 30 seconds without laughing.", "Feed your partner a bite of something.", "Give your partner three genuine compliments, fast."],
    ["Kiss your partner's neck for 15 seconds.", "Whisper the naughtiest thing you can think of in their ear.", "Sit in your partner's lap for the next two rounds.", "Trade one piece of clothing with your partner.", "Give your partner a 30-second lap dance. Fully clothed, for now.", "Let your partner pick one spot for you to kiss.", "Trace a word on your partner's back with your finger. They have to guess it.", "Kiss your partner somewhere other than their lips, slowly."],
    ["Remove one piece of your own clothing.", "Blindfold your partner and kiss them in three places of your choice.", "Give your partner a slow two-minute massage wherever they choose.", "Kiss your way from their wrist up to their shoulder.", "Whisper exactly what you'd do with ten minutes alone together.", "Let your partner remove one piece of your clothing.", "Run an ice cube along your partner's neck, then warm it with a kiss.", "Kiss your partner like you're trying to start something."],
    ["Strip down to your underwear for the rest of the game.", "Kiss your partner for one full minute, no hands allowed.", "Let your partner tie your hands with a tie or scarf for the next round.", "Pick a spot on your partner and tease it with your lips for 30 seconds.", "Give your partner a 60-second strip tease.", "Let your partner guide your hands wherever they want for one minute.", "Pick the next room you two head to. Right now.", "Show your partner, without words, exactly what you want next."],
  ],
  distance: [
    ["Show your partner the most embarrassing photo in your camera roll.", "Sing the chorus of 'your song' on camera.", "Show them something in your room that reminds you of them.", "Give a dramatic reading of your last text to each other.", "Hold eye contact on camera for 30 seconds without laughing.", "Give them a tour of where you are right now, like a travel host."],
    ["Send a voice note saying what you'd do if you were next to them right now.", "Blow a kiss at the camera, then show them where you'd put it.", "Show them the outfit you'd wear to seduce them on your next date.", "Text them three emojis that describe your plans for your next visit.", "Bite your lip at the camera for five seconds without laughing.", "Describe the first thing you'll do when you see them again. Don't hold back.", "Tell them which body part of theirs you miss most, and why.", "Send them a photo of where you'd want them to kiss you."],
    ["Change into something you know drives them crazy, on camera.", "Send a selfie from your sexiest angle.", "Read them a flirty message in your most seductive voice.", "Tell them where you want their hands right now.", "Slowly take off one accessory or piece of clothing on camera.", "Turn the lights down low for the rest of the game.", "Whisper their name into the mic like you mean it.", "Show them where you'd want to be kissed first."],
    ["Take off one piece of clothing on camera, slowly.", "Show them what you'd wear to bed for them tonight.", "Send a voice note describing your perfect night together. No holding back.", "Tell them, in detail, a fantasy you want to act out on your next visit.", "Describe your next kiss in slow motion, from start to finish.", "Let them choose what you take off next.", "Tell them exactly what you're imagining right now.", "Plan your reunion night minute by minute, out loud."],
  ],
};
