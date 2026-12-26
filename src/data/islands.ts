export interface Island {
  id: string
  name: string
  /** For the progress counter and the bridge signs. */
  shortName: string
  /** Width of a bridge sign that just fits the short name and an arrow. */
  signWidth: number
  x: number
  z: number
  radius: number
  /** Varies the coastline. */
  twist: number
  grass: [string, string]
  leaves: [lower: string, upper: string]
  bugs: number
  /** Where someone who starts here lands (always on a path) and finds Pip, relative to the centre, and the chest they see first. */
  landing: { player: [number, number]; pip: [number, number]; chest: string }
}

export const islands: Island[] = [
  {
    id: 'career',
    name: 'Career Island',
    shortName: 'Career',
    signWidth: 2.55,
    x: 0,
    z: 0,
    radius: 28,
    twist: 0,
    grass: ['#7fcf5c', '#74c655'],
    leaves: ['#2f9e5b', '#46b868'],
    bugs: 7,
    landing: { player: [0, 22], pip: [-2.6, 21.6], chest: 'apt' },
  },
  {
    id: 'opensource',
    name: 'Open Source Island',
    shortName: 'Open Source',
    signWidth: 3.73,
    x: -62,
    z: 0,
    radius: 24,
    twist: 2,
    grass: ['#5fbd74', '#55b06a'],
    leaves: ['#1f7a6b', '#2c9a84'],
    bugs: 5,
    landing: { player: [16.6, 3.8], pip: [19, 3], chest: 'leoquery' },
  },
  {
    id: 'education',
    name: 'Edu & Games Island',
    shortName: 'Edu & Games',
    signWidth: 3.84,
    x: 59,
    z: 0,
    radius: 21,
    twist: 4,
    grass: ['#a3d160', '#98c757'],
    leaves: ['#d9722a', '#f0a03a'],
    bugs: 4,
    landing: { player: [-12.4, 3.8], pip: [-14.8, 3], chest: 'uva' },
  },
]

/** Pairs of island ids joined by a bridge. */
export const bridgeLinks: [string, string][] = [
  ['career', 'opensource'],
  ['career', 'education'],
]

export const islandById = (id: string) => islands.find((i) => i.id === id)!

/** Converts a spot relative to an island's centre into world coordinates. */
export function onIsland(id: string, x: number, z: number): [number, number] {
  const island = islandById(id)
  return [island.x + x, island.z + z]
}
