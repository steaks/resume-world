import { playerPosition } from './world'

const SWING_REACH = 1.75
const SWING_HALF_ANGLE = 1.3
export const HURT_SECONDS = 1

/** Per-frame combat state shared by the player and the bugs. Written by Player.tsx. */
export const combat = {
  /** Direction the player faces. */
  heading: Math.PI,
  swinging: false,
  /** Counts swings, so that one swing hits each bug only once. */
  swing: 0,
  /** How fast the player is walking. */
  vx: 0,
  vz: 0,
  /** Seconds of invulnerability left after a bump. */
  hurt: 0,
  /** Knockback velocity; fades out by itself. */
  knockX: 0,
  knockZ: 0,
}

/** Ids of the bugs that have noticed the player and not lost interest. Written by Bugs.tsx. */
export const hunters = new Set<string>()

/** Whether the sword is hitting something of radius `r` at this spot. */
export function swordHits(x: number, z: number, r: number) {
  if (!combat.swinging) return false
  const dx = x - playerPosition.x
  const dz = z - playerPosition.z
  const distance = Math.hypot(dx, dz)
  if (distance > SWING_REACH + r) return false
  if (distance < r + 0.4) return true
  const facing = (dx * Math.sin(combat.heading) + dz * Math.cos(combat.heading)) / distance
  return facing > Math.cos(SWING_HALF_ANGLE)
}

/** Knocks the player away from a point. Returns false if they were still recovering. */
export function bumpPlayer(fromX: number, fromZ: number) {
  if (combat.hurt > 0) return false
  const dx = playerPosition.x - fromX
  const dz = playerPosition.z - fromZ
  const distance = Math.hypot(dx, dz) || 1
  combat.knockX = (dx / distance) * 11
  combat.knockZ = (dz / distance) * 11
  combat.hurt = HURT_SECONDS
  return true
}
