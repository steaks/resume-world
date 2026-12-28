import { MathUtils, Vector3 } from 'three'
import { bugs } from '../data/bugs'
import { bridgeLinks, islandById, islands, onIsland, type Island } from '../data/islands'
import { landmarks } from '../data/landmarks'
import { npcs } from '../data/npcs'
import { climber, onWall } from './climb'
import { DECK, onHighway, stayOnHighway } from './road'

const { smoothstep, lerp } = MathUtils

/** Where the player and Pip stand if the game starts on this island. */
const landings = islands.map((i) => ({
  island: i.id,
  player: onIsland(i.id, ...i.landing.player),
  pip: onIsland(i.id, ...i.landing.pip),
}))

const at = (island: string, x: number, z: number) => {
  const [wx, wz] = onIsland(island, x, z)
  return { x: wx, z: wz }
}

interface Signpost {
  x: number
  z: number
  lines: string[]
  width?: number
  /** Height of each line. */
  tall?: number
  /** Stands on a foot at each end, instead of one in the middle. */
  wide?: boolean
}

const guideposts: Signpost[] = [
  { ...at('career', 3.2, 16.6), lines: ['← APT, 2011', 'Hurdlr, 2014 →'] },
  { ...at('career', 3.4, 2.2), lines: ['↑ Krunkite, now', '← Freelance, 2016', 'Datasembly, 2017 →'] },
  { ...at('opensource', 8.4, 2), lines: ['↑ Leo Query', '↓ Contributions', '← Exceptions.js'] },
  { ...at('opensource', -8.4, 3.2), lines: ['← Stack Overflow', '↓ Code Ducky'] },
  { ...at('education', 3.6, 2.6), lines: ["↑ Nina's Five", '↓ Rock climbing', '↓ League of Legends'] },
]

/** Big boards naming each island by its entrance. */
export const boards = [
  { ...at('career', -5.6, 17.6), text: 'CAREER ISLAND' },
  { ...at('opensource', 18.4, -4.4), text: 'OPEN SOURCE ISLAND' },
  { ...at('education', -13.4, -3.6), text: 'EDU & GAMES ISLAND' },
]

/** Live player position, shared between the player, camera and chests. */
export const playerPosition = new Vector3(landings[0].player[0], 0, landings[0].player[1])

/** Live NPC positions. They stroll about, and the player bumps into them. */
export const npcPositions = new Map(npcs.map((n) => [n.id, new Vector3(n.home[0], 0, n.home[1])]))

/** Puts the player on an island, with Pip there to greet them. */
export function land(island: string) {
  const { player, pip } = landings.find((l) => l.island === island)!
  playerPosition.set(player[0], 0, player[1])
  npcPositions.get('pip')!.set(pip[0], 0, pip[1])
}

/** Distance inland from one island's wobbly shoreline. Mirrored in Water's shader. */
function inlandOf(island: Island, x: number, z: number) {
  const dx = x - island.x
  const dz = z - island.z
  const a = Math.atan2(dz, dx)
  const wobble = 1.6 * Math.sin(3 * a + island.twist) + Math.sin(5 * a + 2 * island.twist + 1)
  return island.radius + wobble - Math.hypot(dx, dz)
}

/** Distance inland from the nearest shore (negative = out at sea). */
export function inland(x: number, z: number) {
  let best = -Infinity
  for (const island of islands) best = Math.max(best, inlandOf(island, x, z))
  return best
}

export function nearestIsland(x: number, z: number) {
  return islands.reduce((a, b) => (inlandOf(a, x, z) > inlandOf(b, x, z) ? a : b))
}

export const BRIDGE_HALF_WIDTH = 1.4
const BRIDGE_ARCH = 0.9

/** Each bridge reaches a little way onto the land at both ends. */
export const bridges = bridgeLinks.map(([fromId, toId]) => {
  const from = islandById(fromId)
  const to = islandById(toId)
  const distance = Math.hypot(to.x - from.x, to.z - from.z)
  const ux = (to.x - from.x) / distance
  const uz = (to.z - from.z) / distance
  const landing = (island: Island, dx: number, dz: number) => {
    let r = island.radius + 3
    while (inlandOf(island, island.x + dx * r, island.z + dz * r) < 3.4) r -= 0.1
    return r
  }
  const start = landing(from, ux, uz)
  const end = distance - landing(to, -ux, -uz)
  return {
    from,
    to,
    x: from.x + ux * start,
    z: from.z + uz * start,
    ux,
    uz,
    length: end - start,
  }
})

/** Where a point is relative to a bridge: distance along it and off to its side. */
function alongBridge(b: (typeof bridges)[number], x: number, z: number) {
  const dx = x - b.x
  const dz = z - b.z
  return { along: dx * b.ux + dz * b.uz, side: dz * b.ux - dx * b.uz }
}

export const deckHeight = (along: number, length: number) =>
  0.93 + BRIDGE_ARCH * Math.sin(MathUtils.clamp(along / length, 0, 1) * Math.PI)

/** Height to stand at: the ground, or a bridge deck if there is one here. */
export function floorHeight(x: number, z: number) {
  if (onHighway(z)) return DECK
  if (onWall(z)) return climber.y
  let height = groundHeight(x, z)
  for (const b of bridges) {
    const { along, side } = alongBridge(b, x, z)
    if (along > 0 && along < b.length && Math.abs(side) < BRIDGE_HALF_WIDTH) {
      height = Math.max(height, deckHeight(along, b.length))
    }
  }
  return height
}

const localPaths: Record<string, [number, number][][]> = {
  career: [
    [
      [0, 22],
      [0, -9],
    ],
    [
      [-12, 13],
      [0, 13.5],
      [12, 13],
    ],
    [
      [-26, 0],
      [-13, -2.2],
      [0, -1],
      [13, -2.2],
      [26, 0],
    ],
  ],
  opensource: [
    [
      [23, 0],
      [12, -1],
      [0, -0.6],
      [-13, 0.6],
    ],
    [
      [12, -1],
      [12, -3],
    ],
    // A dead end to start from. See landing in islands.ts.
    [
      [16.4, -0.6],
      [16.6, 3.8],
    ],
    [
      [0, -0.6],
      [0, -7],
    ],
    [
      [5.6, -0.8],
      [5.6, 13],
      [12, 13],
    ],
    [
      [5.6, 13],
      [0, 14.5],
      [-5.6, 13],
      [-5.6, 0],
    ],
  ],
  education: [
    [
      [-22, 0],
      [-6, -1],
      [8, -1],
    ],
    [
      [-6, -1],
      [-6, -3],
    ],
    // A dead end to start from. See landing in islands.ts.
    [
      [-12.2, -0.6],
      [-12.4, 3.8],
    ],
    [
      [8, -1],
      [8, -3],
    ],
    [
      [1, -1],
      [1, 12],
    ],
    [
      [-6, 11.8],
      [1, 12],
      [8, 11.8],
    ],
  ],
}
const paths = Object.entries(localPaths).flatMap(([id, list]) =>
  list.map((path) => path.map(([x, z]) => onIsland(id, x, z))),
)

/** Half the width of a footpath. */
export const PATH_HALF_WIDTH = 0.95

/** The round ends of the dead-end paths where these islands start. */
const clearings = ['opensource', 'education'].map((id) => ({ ...at(id, ...islandById(id).landing.player), r: 1.9 }))

/** Distance from the nearest footpath. The input is wobbled so that the paths meander. */
export function pathDistance(x: number, z: number) {
  const px = x + 0.45 * Math.sin(z * 0.55)
  const pz = z + 0.45 * Math.sin(x * 0.5)
  // A clearing counts as path right up to its edge.
  let nearest = Math.min(...clearings.map((c) => Math.max(0, Math.hypot(x - c.x, z - c.z) - c.r + PATH_HALF_WIDTH)))
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1]
      const dx = path[i][0] - ax
      const dz = path[i][1] - az
      const t = MathUtils.clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1)
      nearest = Math.min(nearest, Math.hypot(px - ax - t * dx, pz - az - t * dz))
    }
  }
  return nearest
}

/** Right beside each end of each bridge, saying where it leads. The edge of the board lines up with the end of the deck. */
const bridgeSigns = bridges.flatMap((b) =>
  [
    { end: 0, inward: -1, island: b.to },
    { end: b.length, inward: 1, island: b.from },
  ].map(({ end, inward, island }) => {
    const side = Math.sign(b.ux * inward)
    return {
      x: b.x + b.ux * end + (side * island.signWidth) / 2,
      // Behind the bridge, so that it never hides the player.
      z: b.z + b.uz * end - BRIDGE_HALF_WIDTH - 0.8,
      lines: [side < 0 ? `${island.shortName} →` : `← ${island.shortName}`],
      width: island.signWidth,
      tall: 0.86,
      wide: true,
    }
  }),
)

export const signposts: Signpost[] = [...guideposts, ...bridgeSigns]

export const chestDistance = (x: number, z: number) =>
  Math.min(...landmarks.map((l) => Math.hypot(x - l.chest[0], z - l.chest[1])))

export function groundHeight(x: number, z: number) {
  const d = inland(x, z)
  let hills = 0.9 * Math.sin(x * 0.24 + 1) * Math.cos(z * 0.21) * smoothstep(d, 3, 9)
  for (const l of landmarks) {
    hills *= smoothstep(Math.hypot(x - l.position[0], z - l.position[1]), 7, 12)
  }
  return lerp(-2, 0.9, smoothstep(d, -4, 4)) + hills
}

/** The middle of the net on the tennis court. */
const [freelanceX, freelanceZ] = landmarks.find((l) => l.id === 'freelance')!.position
export const court = { x: freelanceX, z: freelanceZ + 0.4 }

const safeZones = [
  { ...court, r: 5.5 },
  ...landings.map(({ player: [x, z] }) => ({ x, z, r: 5 })),
  ...landmarks.map((l) => ({ x: l.chest[0], z: l.chest[1], r: 4 })),
  ...npcs.map((n) => ({ x: n.home[0], z: n.home[1], r: n.wander + 2.6 })),
]

/** Bugs keep out of these, so nobody has to fight to open a chest or have a chat. */
export const inSafeZone = (x: number, z: number, margin = 0) =>
  safeZones.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + margin)

export function leaveSafeZones(p: Vector3) {
  for (const s of safeZones) {
    const distance = Math.hypot(p.x - s.x, p.z - s.z) || 0.001
    if (distance < s.r) {
      p.x = s.x + ((p.x - s.x) / distance) * s.r
      p.z = s.z + ((p.z - s.z) / distance) * s.r
    }
  }
}

type Collider = { x: number; z: number; r: number } | { x: number; z: number; halfW: number; halfD: number }

export interface Prop {
  x: number
  z: number
  scale: number
  spin: number
}

// Small seeded generator so the island looks the same on every visit.
let seed = 20
const random = () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

function scatterOn(
  island: Island,
  count: number,
  minInland: number,
  pathGap: number,
  spacing: number,
  avoid: Prop[] = [],
): Prop[] {
  const props: Prop[] = []
  for (let tries = 0; props.length < count && tries < 6000; tries++) {
    const x = island.x + (random() - 0.5) * 2.1 * island.radius
    const z = island.z + (random() - 0.5) * 2.1 * island.radius
    if (inland(x, z) < minInland || pathDistance(x, z) < pathGap) continue
    if (landmarks.some((l) => Math.hypot(x - l.position[0], z - l.position[1]) < 7)) continue
    if (chestDistance(x, z) < pathGap + 1.6) continue
    if (boards.some((b) => Math.abs(x - b.x) < 4.6 && Math.abs(z - b.z) < 2.3)) continue
    if (signposts.some((s) => Math.hypot(x - s.x, z - s.z) < (s.width ?? 3) / 2 + 0.7)) continue
    if (landings.some((l) => [l.player, l.pip].some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 2.4))) continue
    if (npcs.some((n) => Math.hypot(x - n.home[0], z - n.home[1]) < n.wander + 1.6)) continue
    if ([...avoid, ...props].some((p) => Math.hypot(x - p.x, z - p.z) < spacing)) continue
    props.push({ x, z, scale: 0.8 + random() * 0.5, spin: random() * Math.PI * 2 })
  }
  return props
}

/** Counts are per 1000 square units, so every island is equally lush. */
function scatter(density: number, minInland: number, pathGap: number, spacing: number, avoid?: Prop[]) {
  return islands.flatMap((island) => {
    const count = Math.round((density * Math.PI * island.radius ** 2) / 1000)
    return scatterOn(island, count, minInland, pathGap, spacing, avoid)
  })
}

export const trees = scatter(22, 4, 3, 2.3)
// Kept away from trees and the waterline so the player cannot get wedged between them.
export const rocks = scatter(7, 2.6, 2.4, 3, trees)
export const flowers = scatter(62, 4, 1.4, 0.5)
export const tufts = scatter(130, 4, 1.3, 0.4)

function placeBugs() {
  const spots: Vector3[] = []
  for (const bug of bugs) {
    const island = islandById(bug.island)
    // Loosen the spacing if an island is too crowded to fit another bug.
    for (let tries = 0; ; tries++) {
      const spacing = Math.max(0, 6 - tries / 400)
      const x = island.x + (random() - 0.5) * 2 * island.radius
      const z = island.z + (random() - 0.5) * 2 * island.radius
      if (inland(x, z) < 3 || inSafeZone(x, z, 0.5)) continue
      if (landmarks.some((l) => Math.hypot(x - l.position[0], z - l.position[1]) < 5.5)) continue
      if ([...trees, ...rocks].some((p) => Math.hypot(x - p.x, z - p.z) < 1.4)) continue
      if (spots.some((p) => Math.hypot(x - p.x, z - p.z) < spacing)) continue
      spots.push(new Vector3(x, 0, z))
      break
    }
  }
  return spots
}

/** Live bug positions. */
export const bugPositions = new Map(placeBugs().map((spot, i) => [bugs[i].id, spot]))

/**
 * Solid parts of each building, relative to its centre. Pieces that sit side by side overlap so
 * there are no gaps to squeeze into; the main building goes last so that its walls always win.
 */
const solids: Record<string, Collider[]> = {
  krunkite: [{ x: 0, z: -0.6, halfW: 2.65, halfD: 0.6 }],
  datasembly: [
    { x: -3.6, z: 1.3, halfW: 1.8, halfD: 0.7 },
    { x: 0, z: 0, halfW: 4, halfD: 2.2 },
  ],
  hurdlr: [
    { x: 0, z: -2.3, halfW: 3, halfD: 0.3 },
    { x: 0, z: 0, halfW: 3.6, halfD: 1.4 },
  ],
  apt: [
    { x: -3.4, z: 0.8, r: 0.95 },
    { x: 3.4, z: 0.8, r: 0.95 },
    { x: 0, z: 0, r: 2.7 },
  ],
  leoquery: [
    { x: 3.1, z: 1.2, halfW: 1.2, halfD: 0.6 },
    { x: 0, z: 0, halfW: 2.5, halfD: 1.9 },
  ],
  uva: [
    { x: 0, z: 1.4, halfW: 2.2, halfD: 1.6 },
    { x: 0, z: -0.8, r: 2.6 },
  ],
  freelance: [
    { x: 0, z: 0.4, halfW: 0.12, halfD: 2.2 },
    { x: 0, z: -2.7, halfW: 1.2, halfD: 0.3 },
  ],
  codeducky: [{ x: 0, z: 0, r: 3.2 }],
  stackoverflow: [
    { x: 2.6, z: 1, halfW: 0.9, halfD: 0.7 },
    { x: 0, z: 0, halfW: 2.1, halfD: 1.7 },
  ],
  exceptions: [{ x: 0, z: 0.1, halfW: 2.5, halfD: 0.8 }],
  contributor: [{ x: 0, z: 0, halfW: 2.7, halfD: 0.8 }],
  climbing: [{ x: 0, z: -0.6, halfW: 2.4, halfD: 1 }],
  cards: [{ x: 0, z: 0.2, halfW: 3, halfD: 1.4 }],
  league: [{ x: 0, z: 0, r: 1.8 }],
}

/** The tennis players. Rally.tsx moves these when one makes room for the player. */
export const courtPlayers = [-1, 1].map((side) => ({
  x: court.x + side * 4.4,
  z: court.z + side * 1.05,
  halfW: 0.35,
  halfD: 1.15,
}))

const colliders: Collider[] = [
  ...courtPlayers,
  ...trees.map((t) => ({ x: t.x, z: t.z, r: 0.4 * t.scale })),
  ...rocks.map((t) => ({ x: t.x, z: t.z, r: 0.6 * t.scale })),
  ...guideposts.map((s) => ({ x: s.x, z: s.z, r: 0.25 })),
  ...bridgeSigns.map((s) => ({ x: s.x, z: s.z, halfW: s.width / 2, halfD: 0.15 })),
  ...boards.map((b) => ({ x: b.x, z: b.z, halfW: 2.7, halfD: 0.2 })),
  ...landmarks.flatMap((l) => solids[l.id].map((c) => ({ ...c, x: c.x + l.position[0], z: c.z + l.position[1] }))),
  ...landmarks.map((l) => ({ x: l.chest[0], z: l.chest[1], halfW: 0.6, halfD: 0.42 })),
]

const PLAYER_RADIUS = 0.38
const NPC_RADIUS = 0.3
const SHORE_LIMIT = 1.1

/** Moves `p` out of anything solid and back onto the island. Sliding along walls falls out of this. */
export function resolveCollisions(p: Vector3) {
  if (onHighway(p.z)) return stayOnHighway(p)
  if (onWall(p.z)) return
  // Leaving one obstacle can push you into its neighbour, so settle over a few passes.
  for (let pass = 0; pass < 3; pass++) {
    for (const npc of npcPositions.values()) pushOutOfCircle(p, npc.x, npc.z, NPC_RADIUS)
    resolveObstacles(p)
  }
}

function pushOutOfCircle(p: Vector3, x: number, z: number, r: number) {
  const dx = p.x - x
  const dz = p.z - z
  const distance = Math.hypot(dx, dz) || 0.001
  const overlap = r + PLAYER_RADIUS - distance
  if (overlap > 0) {
    p.x += (dx / distance) * overlap
    p.z += (dz / distance) * overlap
  }
}

/** One pass over everything that never moves: scenery, buildings and the shore. */
export function resolveObstacles(p: Vector3) {
  for (const c of colliders) {
    if ('r' in c) {
      pushOutOfCircle(p, c.x, c.z, c.r)
    } else {
      const dx = p.x - c.x
      const dz = p.z - c.z
      const overlapX = c.halfW + PLAYER_RADIUS - Math.abs(dx)
      const overlapZ = c.halfD + PLAYER_RADIUS - Math.abs(dz)
      if (overlapX > 0 && overlapZ > 0) {
        if (overlapX < overlapZ) p.x += Math.sign(dx || 1) * overlapX
        else p.z += Math.sign(dz || 1) * overlapZ
      }
    }
  }
  keepAshore(p)
}

function keepAshore(p: Vector3) {
  const beyond = SHORE_LIMIT - inland(p.x, p.z)
  if (beyond <= 0) return
  for (const b of bridges) {
    const { along, side } = alongBridge(b, p.x, p.z)
    if (along < 0 || along > b.length) continue
    // Over open water a stumble past the railing puts you back on the deck.
    const catchWidth = BRIDGE_HALF_WIDTH + (beyond > 0.8 ? 1 : 0)
    if (Math.abs(side) > catchWidth) continue
    const limit = BRIDGE_HALF_WIDTH - 0.35
    const shift = MathUtils.clamp(side, -limit, limit) - side
    p.x -= b.uz * shift
    p.z += b.ux * shift
    return
  }
  const island = nearestIsland(p.x, p.z)
  const dx = p.x - island.x
  const dz = p.z - island.z
  const r = Math.hypot(dx, dz)
  p.x -= (dx / r) * beyond
  p.z -= (dz / r) * beyond
}
