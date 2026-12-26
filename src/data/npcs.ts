import { islandById, islands, onIsland } from './islands'
import { landmarks } from './landmarks'

interface TalkContext {
  /** Ids of landmarks whose chest has been opened. */
  collected: string[]
  /** Where the player is standing. */
  x: number
  z: number
  /** Whether they are playing with their thumbs. */
  touch: boolean
}

export interface Npc {
  id: string
  name: string
  home: [x: number, z: number]
  /** How far they stroll from home. 0 stands still. */
  wander: number
  look: { kind: 'villager' | 'lion'; shirt: string; hair: string; skin: string; hat?: string } | { kind: 'duck' }
  /** One entry per press of the action button. */
  lines: string[] | ((context: TalkContext) => string[])
}

/** "up and to the left", as seen on screen. */
function direction(dx: number, dz: number) {
  const vertical = Math.abs(dz) > Math.abs(dx) * 0.4 ? (dz < 0 ? 'up' : 'down') : ''
  const horizontal = Math.abs(dx) > Math.abs(dz) * 0.4 ? (dx < 0 ? 'left' : 'right') : ''
  if (vertical && horizontal) return `${vertical} and to the ${horizontal}`
  return vertical ? `straight ${vertical}` : `to the ${horizontal}`
}

/** What Pip says about the island where the game started. */
const welcome: Record<string, string[]> = {
  career: [
    "This is Career Island. Follow the path to walk through Steven's jobs in order.",
    'The left bridge goes to Open Source Island. The right one goes to Edu & Games Island.',
  ],
  opensource: [
    'This is Open Source Island. It has the code Steven shares, and the things Steven writes.',
    'The bridge on the right goes to Career Island. Edu & Games Island is on the far side of that.',
  ],
  education: [
    'This is Edu & Games Island. It has where Steven studied, and what Steven does for fun.',
    'The bridge on the left goes to Career Island. Open Source Island is on the far side of that.',
  ],
}

function guideLines({ collected, x, z, touch }: TalkContext) {
  const left = landmarks.filter((l) => !collected.includes(l.id))
  if (left.length === 0) {
    return ['You found every treasure on the islands!', "Now you know Steven's whole story. Go say hello."]
  }
  const here = islands.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b))
  // Finish this island in order before sending anyone over a bridge.
  const next = left.find((l) => l.island === here.id) ?? left[0]
  const hint =
    next.island === here.id
      ? `Your next chest is ${next.name}. Head ${direction(next.chest[0] - x, next.chest[1] - z)}.`
      : `Your next chest is ${next.name}, on ${islandById(next.island).name}. The bridge is ${direction(
          islandById(next.island).x - here.x,
          islandById(next.island).z - here.z,
        )}.`
  if (collected.length > 0) return [`${collected.length} down, ${left.length} to go!`, hint]
  return [
    "Welcome to Resume World! I'm Pip.",
    "Steven's resume is blank! Every chest you open fills in a piece of it.",
    ...welcome[here.id],
    hint,
    `The grass is full of bugs. ${touch ? 'Tap the sword' : 'Press F'} to attack and squash them.`,
    'They bite! Chests refill your hearts, and bugs leave you alone near chests and people.',
    `${touch ? 'Tap the map to see it all' : 'Press M to see the map'}, or come back any time you need directions.`,
  ]
}

// Pip gives directions. Everyone else is only here for the jokes: the chests cover the resume.
export const npcs: Npc[] = [
  {
    id: 'pip',
    name: 'Pip',
    // Moves to wherever the game starts. See land() in world.ts.
    home: onIsland('career', ...islandById('career').landing.pip),
    wander: 0,
    look: { kind: 'villager', shirt: '#7a5bd0', hair: '#d9722a', skin: '#f6c79b', hat: '#ffd23f' },
    lines: guideLines,
  },
  {
    id: 'scoop',
    name: 'Scoop, reporter',
    home: onIsland('career', -3.7, -8.4),
    wander: 0,
    look: { kind: 'villager', shirt: '#8d6e4f', hair: '#26190f', skin: '#c98d5f', hat: '#6b4226' },
    lines: ['Stop the presses! Has anyone checked this source?', 'My source says yes. My source is me.'],
  },
  {
    id: 'penny',
    name: 'Penny, shopper',
    home: onIsland('career', 9, -2.4),
    wander: 0.8,
    look: { kind: 'villager', shirt: '#e05a47', hair: '#5b3620', skin: '#8f5a3a' },
    lines: [
      'I only came in for cereal. Then I started comparing prices.',
      'That was three days ago. I still forgot the milk.',
    ],
  },
  {
    id: 'miles',
    name: 'Miles, driver',
    home: onIsland('career', 15.8, 12.6),
    wander: 0.6,
    look: { kind: 'villager', shirt: '#2b9c5e', hair: '#d8c48a', skin: '#f6c79b', hat: '#e05a47' },
    lines: ["I've been driving all day and I haven't moved an inch.", "Best gas mileage I've ever had."],
  },
  {
    id: 'half',
    name: 'Dr. Half, scientist',
    home: onIsland('career', -15.8, 12.6),
    wander: 0.6,
    look: { kind: 'villager', shirt: '#f7f9fb', hair: '#b4bdc7', skin: '#c98d5f' },
    lines: [
      'Perfect timing! I need one more person for the control group.',
      'Your job is to do nothing at all. Yes, just like that. Wonderful.',
      'You may be the most average person I have ever met. Congratulations!',
    ],
  },
  {
    id: 'leo',
    name: 'Leo',
    home: onIsland('opensource', 8.2, -2.6),
    wander: 0,
    look: { kind: 'lion', shirt: '#2c9c8f', hair: '#d9722a', skin: '#ffc94d' },
    lines: [
      "Rawr. I'm Leo. I fetch data. Asynchronously.",
      "I'd tell you a joke about promises, but I'm still waiting for it to resolve.",
    ],
  },
  {
    id: 'quinn',
    name: 'Quinn, student',
    home: onIsland('education', -9.4, -2),
    wander: 0.6,
    look: { kind: 'villager', shirt: '#24386b', hair: '#26190f', skin: '#8f5a3a', hat: '#e0702c' },
    lines: ["Shh, I'm studying.", "I've highlighted the important parts. It's the whole book."],
  },
  {
    id: 'ace',
    name: 'Ace, tennis player',
    home: onIsland('career', -16.8, -3.2),
    wander: 0.8,
    look: { kind: 'villager', shirt: '#ffffff', hair: '#5b3620', skin: '#f6c79b', hat: '#35b6e6' },
    lines: [
      'Those two have been at it all day. Neither one will let the other win.',
      'I asked if I could play the winner. That was in March.',
    ],
  },
  {
    id: 'cliff',
    name: 'Cliff, climber',
    home: onIsland('education', -9.9, 11.4),
    wander: 0,
    look: { kind: 'villager', shirt: '#ff9d3b', hair: '#26190f', skin: '#c98d5f', hat: '#e05a47' },
    lines: [
      "I've almost made it to the top. I've been saying that since Tuesday.",
      "I'm not stuck. I'm enjoying the view of this one rock.",
    ],
  },
  {
    id: 'flash',
    name: 'Flash, photographer',
    home: onIsland('opensource', -3.8, -7),
    wander: 0,
    look: { kind: 'villager', shirt: '#3b4552', hair: '#d9722a', skin: '#f6c79b', hat: '#e05a47' },
    lines: ['Say "undefined is not a function"!', "Oh no, you blinked. That's fine. We'll call it a known issue."],
  },
  {
    id: 'quincy',
    name: 'Quincy, asker of questions',
    home: onIsland('opensource', -16.8, 1),
    wander: 0,
    look: { kind: 'villager', shirt: '#f08a24', hair: '#26190f', skin: '#8f5a3a' },
    lines: [
      'How do I climb a tower of books? Please help, it is urgent.',
      'Never mind, I fixed it.',
      "No, I won't be saying how.",
    ],
  },
  {
    id: 'fern',
    name: 'Fern, maintainer',
    home: onIsland('opensource', 8.6, 11.6),
    wander: 0,
    look: { kind: 'villager', shirt: '#2c9a84', hair: '#5b3620', skin: '#c98d5f', hat: '#d8c48a' },
    lines: [
      'I look after the branches. They all grow back into the trunk eventually.',
      'I label every change I make. The labels all say "fix stuff".',
    ],
  },
  {
    id: 'jack',
    name: 'Jack, card player',
    home: onIsland('education', 11.9, -3),
    wander: 0,
    look: { kind: 'villager', shirt: '#26190f', hair: '#26190f', skin: '#c98d5f', hat: '#e0392b' },
    lines: ['Pick a card. Any card. No, not that one.', "Is this your card? No? Then you're holding it wrong."],
  },
  {
    id: 'gil',
    name: 'Gil, gamer',
    home: onIsland('education', 11.8, 10.6),
    wander: 0,
    look: { kind: 'villager', shirt: '#2b9c5e', hair: '#7a5bd0', skin: '#f6c79b' },
    lines: [
      'One more game, then bed.',
      "That one didn't count. I had the sun in my eyes.",
      'Okay. One more game, THEN bed.',
    ],
  },
  {
    id: 'bill',
    name: 'Bill',
    home: onIsland('opensource', -4, 15.4),
    wander: 1.2,
    look: { kind: 'duck' },
    lines: [
      'Quack.',
      'Sorry. Force of habit. Explain your bug to me, one line at a time.',
      '...See? You found it yourself.',
    ],
  },
  {
    id: 'drake',
    name: 'Drake',
    home: onIsland('opensource', 4, 15.4),
    wander: 1.2,
    look: { kind: 'duck' },
    lines: ['Quack quack. (Have you tried clearing the cache?)'],
  },
  {
    id: 'puddles',
    name: 'Puddles',
    home: onIsland('opensource', 0, 2.6),
    wander: 1.2,
    look: { kind: 'duck' },
    lines: [
      'The big one in the pond? We call that one Senior Duck.',
      'Never leaves the pond. Only does laps. Great at code review.',
    ],
  },
]
