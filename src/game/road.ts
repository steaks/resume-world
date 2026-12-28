import type { Vector3 } from 'three'

/**
 * The highway Miles left the keys on the far side of. It stands alone in the sea, too far from the islands for either to be seen from
 * the other. The player crosses it away from the camera, towards smaller z.
 */
const centre = { x: 0, z: 300 }
export const DECK = 0.9
/** How far left and right the player can go. */
export const HALF_WIDTH = 9
/** Vehicles that leave one end come back in at the other, out of sight. */
export const ROAD_END = 42

const LANE = 2.4
const FIRST_LANES = 4
const LAST_LANES = 4
const PAVEMENT = 5
const MEDIAN = 2.8

/** Depths of each strip, in world z. */
export const start = { near: centre.z + PAVEMENT, far: centre.z }
export const median = { near: start.far - FIRST_LANES * LANE, far: start.far - FIRST_LANES * LANE - MEDIAN }
export const finish = { near: median.far - LAST_LANES * LANE, far: median.far - LAST_LANES * LANE - PAVEMENT }

/** What the player has come for. */
export const keys = { x: centre.x, z: finish.near - 2.2 }
const KEYS_REACH = 1.3

/** Where the player arrives, and is knocked back to before reaching the median. */
export const arrival = { x: centre.x, z: start.far + 2 }
const refuge = { z: (median.near + median.far) / 2 }

const laneZ = (i: number) =>
  i < FIRST_LANES ? start.far - (i + 0.5) * LANE : median.far - (i - FIRST_LANES + 0.5) * LANE

/** Where the white lines go: between lanes that are side by side. */
export const lines = Array.from({ length: FIRST_LANES + LAST_LANES }, (_, i) => i)
  .filter((i) => i % FIRST_LANES !== 0)
  .map((i) => laneZ(i) + LANE / 2)

const sizes = {
  car: { halfL: 1.25, halfW: 0.6 },
  truck: { halfL: 2.4, halfW: 0.7 },
}
export type VehicleKind = keyof typeof sizes

/** From near to far. `gap` is the clear road between one vehicle and the next. */
const lanes: { way: 1 | -1; speed: number; kind: VehicleKind; gap: number }[] = [
  { way: 1, speed: 4, kind: 'car', gap: 6.5 },
  { way: -1, speed: 5.5, kind: 'car', gap: 7.5 },
  { way: 1, speed: 3.5, kind: 'truck', gap: 6 },
  { way: -1, speed: 7, kind: 'car', gap: 9 },
  { way: 1, speed: 5, kind: 'truck', gap: 7.5 },
  { way: -1, speed: 7.5, kind: 'car', gap: 9.5 },
  { way: 1, speed: 4.5, kind: 'car', gap: 6 },
  { way: -1, speed: 9, kind: 'car', gap: 11 },
]

export const vehicles = lanes.flatMap(({ way, speed, kind, gap }, lane) => {
  const count = Math.round((ROAD_END * 2) / (sizes[kind].halfL * 2 + gap))
  const spacing = (ROAD_END * 2) / count
  return Array.from({ length: count }, (_, i) => ({
    kind,
    way,
    speed,
    z: laneZ(lane),
    // Uneven, so that there are better and worse gaps to choose from, but never bumper to bumper.
    x: -ROAD_END + spacing * i + 0.28 * gap * Math.sin(i * 2.7 + lane * 1.9),
  }))
})

/** Whether a spot in the world is on the highway. */
export const onHighway = (z: number) => z > 200 && z < 380

export function stayOnHighway(p: Vector3) {
  p.x = Math.min(centre.x + HALF_WIDTH, Math.max(centre.x - HALF_WIDTH, p.x))
  p.z = Math.min(start.near + 0.5, Math.max(finish.far + 0.6, p.z))
}

const BONK_SECONDS = 0.75
const PLAYER_RADIUS = 0.28
/** Seconds to enjoy having the keys before going back. */
const PARTY_SECONDS = 1.5

export const trip = {
  /** Whether the player has the keys. */
  found: false,
  time: 0,
  /** Seconds since being hit, or null if on foot. */
  bonk: null as number | null,
  from: { x: 0, z: 0 },
  to: { x: 0, z: 0 },
  /** Height above the ground while flying through the air. */
  lift: 0,
  /** Whether the player has reached the median, and so is knocked back only that far. */
  halfway: false,
}

export function arrive(player: Vector3) {
  player.set(arrival.x, DECK, arrival.z)
  Object.assign(trip, { found: false, time: 0, bonk: null, lift: 0, halfway: false })
}

export function driveOn(dt: number) {
  for (const v of vehicles) {
    v.x += v.way * v.speed * dt
    // Only past the end it is driving towards. Some start a little beyond the other one.
    if (v.x * v.way > ROAD_END) v.x -= v.way * ROAD_END * 2
  }
}

/** Moves the trip on. Says what just happened. */
export function stepTrip(player: Vector3, dt: number): 'hit' | 'found' | 'done' | 'left' | null {
  if (trip.bonk !== null) {
    // Tumbles back through the air to the last safe strip.
    trip.bonk += dt
    const p = Math.min(1, trip.bonk / BONK_SECONDS)
    player.x = trip.from.x + (trip.to.x - trip.from.x) * p
    player.z = trip.from.z + (trip.to.z - trip.from.z) * p
    trip.lift = Math.sin(p * Math.PI) * 3
    if (p === 1) {
      trip.bonk = null
      trip.lift = 0
    }
    return null
  }
  if (trip.found) {
    trip.time += dt
    return trip.time > PARTY_SECONDS ? 'done' : null
  }
  if (player.z > start.near) return 'left'
  if (Math.hypot(player.x - keys.x, player.z - keys.z) < KEYS_REACH) {
    trip.found = true
    return 'found'
  }
  if (player.z < median.near - 0.3) trip.halfway = true
  for (const v of vehicles) {
    const { halfL, halfW } = sizes[v.kind]
    if (Math.abs(player.z - v.z) < halfW + PLAYER_RADIUS && Math.abs(player.x - centre.x - v.x) < halfL + PLAYER_RADIUS) {
      trip.bonk = 0
      trip.from = { x: player.x, z: player.z }
      trip.to = { x: player.x * 0.8, z: trip.halfway ? refuge.z : arrival.z }
      return 'hit'
    }
  }
  return null
}
