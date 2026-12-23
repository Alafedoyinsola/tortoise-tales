// "Ijapa and the Feast in the Sky": a traditional Yoruba tale about why the tortoise's
// shell is cracked, retold in our own words. Each beat sets a scene and either narrates,
// or waits for the listener (their voice, their blinks, their heartbeat).
//
// say:  narrated line. `show` is the subtitle (Yoruba spelled properly); `speak` is how the
//       English voice should pronounce it, when that differs.
// call: storyteller's call; waits for the listener to answer out loud (TALKING signal).
// feathers: each blink gives Ijapa one feather (BLINKING signal).
// drum: the fall. A talking drum plays at the listener's pulse (PULSE_RATE signal).
// song: invites the listener to sing; birds dance while they do (TALKING signal).

export const TITLE = 'Ijapa and the Feast in the Sky';

export const BEATS = [
  { scene: 'fire', say: 'Come closer to the fire. The night is long, and I have a tale for you.' },
  { scene: 'fire', say: 'Where I come from, a story starts with a call, and the listener answers.' },
  { scene: 'fire', say: 'When I say Àló o, you say Àlọ̀. Say it out loud.',
    speak: 'When I say, Ah-low oh, you say, Ah-law. Say it out loud.' },
  { scene: 'fire', call: { show: 'Àló o!', speak: 'Ah-low oh!', answer: 'Àlọ̀!' } },

  { scene: 'famine', say: 'Long ago, the rains forgot our land. The yams shrank in the ground, and every belly was empty.' },
  { scene: 'famine', say: 'Ijapa the tortoise was the hungriest of all, and the cleverest. Too clever, some would say.' },
  { scene: 'sky', say: 'One day the birds of the air were invited to a great feast, high up in the sky.' },
  { scene: 'sky', say: 'Ijapa had no wings. But Ijapa had a sweet tongue.' },
  { scene: 'birds', say: '"My friends," he said to the birds, "take me with you. Each of you, lend me just one feather."' },
  { scene: 'birds', say: 'Help the birds. Every time you blink, a bird gives Ijapa a feather.' },
  { scene: 'birds', feathers: 6 },
  { scene: 'birds', say: 'With a coat of borrowed feathers, Ijapa flapped, and wobbled, and rose into the sky.' },

  { scene: 'feast', say: 'On the way, Ijapa said: "At a feast, every guest takes a new name. Mine shall be All of You."' },
  { scene: 'feast', say: 'In the sky, the hosts set out pounded yam, pepper soup, and palm wine.' },
  { scene: 'feast', say: '"Who is this food for?" asked Ijapa. "For all of you," said the hosts.' },
  { scene: 'feast', say: '"Then it is mine," said Ijapa, "for my name is All of You." And he ate, and ate, and ate.' },
  { scene: 'feast', say: 'The birds got only bones. Ijapa sang with his mouth full. Sing his song with him!' },
  { scene: 'feast', song: { show: 'Ìjàpá o, Ìjàpá, oníwọ̀ra!', speak: 'Ee-jah-pah oh, Ee-jah-pah, oh-nee-waw-rah!', seconds: 9 } },

  { scene: 'angry', say: 'The birds were furious. One by one, each took back its feather.' },
  { scene: 'angry', say: 'Ijapa was left in the sky with nothing but his shell. He begged the parrot: "Tell my wife to spread soft things on the ground, so I can jump."' },
  { scene: 'angry', say: 'But the parrot told his wife: "Bring out every hoe, every pot, every hard thing you own."' },
  { scene: 'fall', say: 'Ijapa looked down. He could not see the ground clearly. He closed his eyes...' },
  { scene: 'fall', drum: { seconds: 14 } },
  { scene: 'crash', say: 'Kpa! He landed on the hoes and the pots, and his shell broke into many pieces.' },
  { scene: 'crash', say: 'A healer gathered the pieces and stuck them back together, one by one.' },
  { scene: 'cracked', say: 'And that is why, to this day, the tortoise\'s shell is cracked.' },
  { scene: 'cracked', say: 'Greed may fill the belly for one night, but it breaks the back for a lifetime.' },
  { scene: 'fire', say: 'Here ends my tale. Ìdí àlọ́ mi rèé.', speak: 'Here ends my tale. Ee-dee ah-law mee ray.' },
];
