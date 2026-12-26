import { onIsland } from './islands'

export interface Landmark {
  id: string
  name: string
  island: string
  /** Puts the map label above the marker, for crowded spots. */
  labelAbove?: boolean
  /** Centre of the building, in world units. The front faces +z (towards the camera). */
  position: [x: number, z: number]
  chest: [x: number, z: number]
  item: { name: string; description: string }
  /** Heading in resources/resume.md to show in the panel. */
  section: string
}

/** `yard` is the distance from the building's centre to its chest, which sits where the path ends. */
const place = (island: string, x: number, z: number, yard = 5.4) => ({
  island,
  position: onIsland(island, x, z),
  chest: onIsland(island, x, z + yard),
})

export const landmarks: Landmark[] = [
  // Career Island runs in date order from the starting point: left, right, left, right, top.
  {
    id: 'apt',
    name: 'APT',
    ...place('career', -12, 7.5),
    item: { name: 'Test & Learn Potion', description: 'Drink half. Compare with the other half.' },
    section: 'APT, Lead Engineer • Software Engineer',
  },
  {
    id: 'hurdlr',
    name: 'Hurdlr',
    ...place('career', 12, 7.5),
    item: { name: 'Mileage Boots', description: 'Every step is logged, and probably deductible.' },
    section: 'Hurdlr, Software Engineer (Employee #5)',
  },
  {
    id: 'freelance',
    name: 'Steven Wexler Co.',
    ...place('career', -13, -9),
    item: { name: 'Racket of Smash', description: 'Serves aces and Android apps.' },
    section: 'Steven Wexler Co., Freelance Software Developer',
  },
  {
    id: 'datasembly',
    name: 'Datasembly',
    ...place('career', 13, -9),
    item: { name: 'Price Scanner', description: 'Beeps 12 billion times a week.' },
    section: 'Datasembly, VP of Engineering (Employee #4)',
  },
  {
    id: 'krunkite',
    name: 'Krunkite',
    ...place('career', 0, -12.4, 2.8),
    item: {
      name: 'Lens of Context',
      description: 'Hold it up to any news story to reveal what was left out.',
    },
    section: 'Krunkite, Founder',
  },

  // In the order you meet them coming off the bridge.
  {
    id: 'leoquery',
    name: 'Leo Query',
    ...place('opensource', 12, -9),
    item: { name: 'Grappling Hook', description: 'It was only a matter of time before you found a hook.' },
    section: 'Leo Query, Author',
  },
  {
    id: 'contributor',
    name: 'Contributions',
    ...place('opensource', 12, 7),
    item: { name: 'Branch of Merging', description: 'No conflicts. Quite rare.' },
    section: 'Open Source Contributor',
  },
  {
    id: 'exceptions',
    name: 'Exceptions.js',
    ...place('opensource', 0, -13),
    item: { name: 'Snapshot Camera', description: 'Catches every mistake. Even that one.' },
    section: 'Exceptions.js, Author',
  },
  {
    id: 'codeducky',
    name: 'Code Ducky',
    labelAbove: true,
    ...place('opensource', 0, 8.5),
    item: { name: 'Rubber Duck', description: 'The most patient debugger ever made.' },
    section: 'Code Ducky, Author',
  },
  {
    id: 'stackoverflow',
    name: 'Stack Overflow',
    ...place('opensource', -13, -5),
    item: { name: 'Quill of Answers', description: 'Has already answered your question. Marked as duplicate.' },
    section: 'Stack Overflow, Top 2% Contributor',
  },

  {
    id: 'uva',
    name: 'UVA',
    ...place('education', -6, -9),
    item: { name: "Engineer's Diploma", description: 'The scroll that started the adventure.' },
    section: 'University of Virginia, B.S. Computer Engineering',
  },
  {
    id: 'climbing',
    name: 'Rock Climbing',
    labelAbove: true,
    ...place('education', -6, 6),
    item: { name: 'Chalk of Courage', description: 'Good for one more try. And one more after that.' },
    section: 'Rock Climbing',
  },
  {
    id: 'cards',
    name: "Nina's Five",
    ...place('education', 8, -9),
    item: { name: 'Winning Hand', description: 'Do not let anyone see it.' },
    section: 'Card Game Development',
  },
  {
    id: 'league',
    name: 'League of Legends',
    ...place('education', 8, 6),
    item: { name: 'Emerald of Rank', description: 'Hard won. Easily lost on a Friday night.' },
    section: 'League of Legends',
  },
]
