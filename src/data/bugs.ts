import { islands, onIsland } from './islands'

/** How each kind fights is in game/bugBrain.ts, and how it looks is in game/bugBodies.tsx. */
export interface BugKind {
  id: 'null' | 'race' | 'segfault' | 'leak'
  name: string
  scale: number
  /** Sword hits needed to squash it. */
  hits: number
  /** Height of the space above its head, before scaling. */
  top: number
}

const bugKinds: BugKind[] = [
  // Vanishes, then reappears behind you.
  { id: 'null', name: 'Null Pointer', scale: 1, hits: 2, top: 1.45 },
  // Races around you, then stings twice in a row.
  { id: 'race', name: 'Race Condition', scale: 0.95, hits: 2, top: 1.2 },
  // A pill bug, armoured until it lands on its back. Pounces on a spot it has no business touching:
  // the one you are standing on.
  { id: 'segfault', name: 'Segmentation Fault', scale: 0.95, hits: 2, top: 1.05 },
  // Keeps growing, and leaves puddles that sting and slow you down.
  { id: 'leak', name: 'Memory Leak', scale: 0.85, hits: 3, top: 1.05 },
]

export const bugs = islands
  .flatMap((island) => island.bugs.map(([x, z, kind]) => ({ island: island.id, home: onIsland(island.id, x, z), kind })))
  .map((bug, i) => ({
    ...bug,
    id: `bug-${i}`,
    kind: bugKinds.find((k) => k.id === bug.kind) ?? bugKinds[i % bugKinds.length],
  }))
