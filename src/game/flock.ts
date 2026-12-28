import { MathUtils } from 'three'
import { onIsland } from '../data/islands'
import { landmarks } from '../data/landmarks'
import { dampAngle } from './angles'
import { combat } from './combat'
import { playerPosition as player } from './world'

const [pondX, pondZ] = landmarks.find((l) => l.id === 'codeducky')!.position

/** Their mother's lap of the pond. She stops to talk. */
export const lap = { angle: 0 }
const LAP_SPEED = 0.35

/** How far the player is from the middle of the pond. */
export const pondDistance = () => Math.hypot(player.x - pondX, player.z - pondZ)
/** The bank, where the player can talk to their mother and let a duckling go. Stops short of the chest. */
export const BANK = 4.7

const GRAB_REACH = 1.6
const JUMP_SECONDS = 0.7
/** Height of the player's head, where a duckling rides. */
const HEAD = 1.6

/** Relative to the island. */
const hidingPlaces: [number, number][] = [
  [-11, 11.5],
  [17.5, -8.5],
  [-6.5, -14],
]

/** lost -> carried -> jumping -> home. They are not out there at all until their mother has asked for help. */
export const ducklings = hidingPlaces.map((spot, i) => {
  const [x, z] = onIsland('opensource', ...spot)
  return {
    x,
    z,
    /** Height off the ground. */
    lift: 0,
    heading: i,
    mode: 'lost' as 'lost' | 'carried' | 'jumping' | 'home',
    time: 0,
    fromX: x,
    fromZ: z,
  }
})

/** The lost duckling in reach, unless the player has their hands full. */
export function ducklingInReach() {
  if (ducklings.some((d) => d.mode === 'carried')) return null
  const i = ducklings.findIndex((d) => d.mode === 'lost' && Math.hypot(player.x - d.x, player.z - d.z) < GRAB_REACH)
  return i < 0 ? null : i
}

export function grab(i: number) {
  Object.assign(ducklings[i], { mode: 'carried', time: 0 })
}

/** Where a duckling swims: in a row behind its mother, on the outside. */
function berth(i: number) {
  const a = lap.angle - 1 - i * 0.5
  return { x: pondX + Math.cos(a) * 2.3, z: pondZ + Math.sin(a) * 2.3, heading: -a }
}

/** Moves them all on. Says when one has just landed in the pond. */
export function stepDucklings(dt: number, clock: number): 'jumped' | 'splash' | null {
  lap.angle += LAP_SPEED * dt
  let event: 'jumped' | 'splash' | null = null
  ducklings.forEach((d, i) => {
    d.time += dt
    if (d.mode === 'lost') {
      const dx = player.x - d.x
      const dz = player.z - d.z
      if (Math.hypot(dx, dz) < 6) d.heading = dampAngle(d.heading, Math.atan2(dx, dz), 6, dt)
      // Hops on the spot, to be noticed.
      d.lift = Math.max(0, Math.sin(clock * 5 + i * 2)) * 0.22
    } else if (d.mode === 'carried') {
      // The player fainted and woke up elsewhere. The duckling waits where it was dropped.
      if (Math.hypot(player.x - d.x, player.z - d.z) > 4) d.mode = 'lost'
      else {
        d.x = player.x
        d.z = player.z
        d.heading = combat.heading
        d.lift = MathUtils.lerp(d.lift, HEAD + Math.abs(Math.sin(d.time * 8)) * 0.06, Math.min(1, dt * 14))
        if (pondDistance() < BANK) {
          Object.assign(d, { mode: 'jumping', time: 0, fromX: d.x, fromZ: d.z })
          event = 'jumped'
        }
      }
    } else {
      const to = berth(i)
      const p = d.mode === 'home' ? 1 : Math.min(1, d.time / JUMP_SECONDS)
      d.x = MathUtils.lerp(d.fromX, to.x, p)
      d.z = MathUtils.lerp(d.fromZ, to.z, p)
      d.lift =
        d.mode === 'home'
          ? 0.1 + Math.sin(clock * 3 + i) * 0.03
          : MathUtils.lerp(HEAD, 0.1, p) + Math.sin(p * Math.PI) * 0.9
      d.heading = dampAngle(d.heading, to.heading, 8, dt)
      if (d.mode === 'jumping' && p === 1) {
        d.mode = 'home'
        event = 'splash'
      }
    }
  })
  return event
}
