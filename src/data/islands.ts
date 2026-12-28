import type { BugKind } from './bugs'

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
  /** Where each bug starts, relative to the centre. Kinds take turns, in the order given in bugs.ts, unless one is named. */
  bugs: [x: number, z: number, kind?: BugKind['id']][]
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
    bugs: [
      [-20.2, 6.8],
      [-7.5, -18],
      [9.5, -16.5],
      [2.9, -1.7],
      [-7, 0.5],
      [20.2, 0.6],
      [19.1, 15.3],
    ],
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
    bugs: [
      [6.1, 15.2],
      [-4.3, 15.7],
      [1.5, -2.5],
      [-9.8, -14.9],
      [-4.1, 0.3],
    ],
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
    bugs: [
      [-1, 17.3],
      [0, 1, 'segfault'],
      [11.8, 1.3, 'leak'],
    ],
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
