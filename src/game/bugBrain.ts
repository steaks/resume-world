import { MathUtils, Vector3 } from 'three'
import type { BugKind } from '../data/bugs'
import { dampAngle } from './angles'
import { bumpPlayer, combat, swordHits } from './combat'
import { dropPuddle } from './puddles'
import { inSafeZone, leaveSafeZones, playerPosition as player, resolveObstacles } from './world'

const SIGHT = 7
/** How far from home a bug will chase before giving up. */
const LEASH = 12
const ROAM = 2.5
const BODY_RADIUS = 0.42
const PLAYER_REACH = 0.38
/** Jumping at least this high clears an attack. */
const JUMPED = 0.5

/**
 * idle -> notice -> stalk -> windup -> attack -> tired -> stalk ...
 * Bugs only hurt during an attack, and every attack has a windup. Null Pointers also fade and hide,
 * Segmentation Faults block and Race Conditions dodge.
 */
export type Mode =
  'idle' | 'notice' | 'stalk' | 'fade' | 'hidden' | 'block' | 'windup' | 'attack' | 'tired' | 'retreat' | 'stunned'

export interface Body {
  position: Vector3
  heading: number
  /** Ground speed, for the legs. */
  speed: number
}

export type Bug = ReturnType<typeof createBug>

export function createBug(kind: BugKind, position: Vector3) {
  return {
    kind,
    body: { position, heading: Math.random() * 6, speed: 0 } as Body,
    home: position.clone(),
    goal: position.clone(),
    rest: Math.random() * 3,
    mode: 'idle' as Mode,
    /** Seconds in this mode. */
    time: 0,
    /** Attacks made since noticing the player. */
    attacks: 0,
    /** Where the current attack is aimed. */
    target: new Vector3(),
    side: 1,
    hits: kind.hits,
    size: 1,
    /** Height off the ground. */
    lift: 0,
    leaked: 0,
    lastSwing: 0,
    /** Counts swings that did no harm. */
    blocked: 0,
    knock: new Vector3(),
  }
}

const enter = (bug: Bug, mode: Mode) => {
  bug.mode = mode
  bug.time = 0
}

/** Modes in which a swing does nothing at all. A bug that is still reeling cannot be hit again. */
const untouchable: Mode[] = ['hidden', 'fade', 'stunned', 'block']

/** A Segmentation Fault is safe inside its armour until it lands on its back. Nothing interrupts it, either. */
const curled = ({ kind, mode }: Bug) => kind.id === 'segfault' && (mode === 'windup' || mode === 'attack')

/** Most bugs can only be hurt once they commit to an attack. Memory Leaks are too slow to protect themselves. */
const guarded = ({ kind, mode }: Bug) =>
  kind.id !== 'leak' && (mode === 'idle' || mode === 'notice' || mode === 'stalk' || mode === 'retreat')

const bugRadius = (bug: Bug) => BODY_RADIUS * bug.kind.scale * bug.size

const away = (p: Vector3) => {
  const dx = p.x - player.x
  const dz = p.z - player.z
  const distance = Math.hypot(dx, dz) || 0.001
  return { x: dx / distance, z: dz / distance, distance }
}

function move(body: Body, vx: number, vz: number, dt: number) {
  body.position.x += vx * dt
  body.position.z += vz * dt
  resolveObstacles(body.position)
  leaveSafeZones(body.position)
  body.speed = Math.hypot(vx, vz)
}

const turn = (body: Body, x: number, z: number, dt: number, pace = 12) => {
  body.heading = dampAngle(body.heading, Math.atan2(x, z), pace, dt)
}

/** Advances one bug. Says whether it was just squashed, or how many hearts it just cost the player. */
export function stepBug(bug: Bug, dt: number, playing: boolean): 'squashed' | number {
  const { kind, body } = bug
  bug.time += dt
  body.speed = 0

  if (playing && bug.lift < 0.6 && !untouchable.includes(bug.mode) && bug.lastSwing !== combat.swing) {
    const { x, z } = body.position
    if (swordHits(x, z, bugRadius(bug))) {
      bug.lastSwing = combat.swing
      const out = away(body.position)
      if (curled(bug)) bug.blocked++
      else if (guarded(bug)) {
        // The swing passes through a ghost, glances off armour, or is dodged.
        bug.blocked++
        bug.knock.set(out.x * 7, 0, out.z * 7)
        enter(bug, kind.id === 'null' ? 'fade' : 'block')
      } else {
        bug.hits--
        if (bug.hits <= 0) return 'squashed'
        bug.knock.set(out.x * 9, 0, out.z * 9)
        bug.lift = 0
        if (kind.id === 'leak') {
          bug.size = Math.max(1, bug.size * 0.7)
          dropPuddle(x, z, 1)
        }
        enter(bug, 'stunned')
      }
    }
  }

  const aware =
    playing &&
    away(body.position).distance < SIGHT &&
    player.distanceTo(bug.home) < LEASH &&
    !inSafeZone(player.x, player.z)
  if (!aware && bug.mode !== 'idle' && bug.mode !== 'stunned') {
    enter(bug, 'idle')
    bug.attacks = 0
    bug.lift = 0
  }
  if (kind.id === 'leak') {
    const growing = aware && bug.mode !== 'stunned'
    bug.size = MathUtils.clamp(bug.size + dt * (growing ? 0.2 : -0.3), 1, 2.4)
  }

  switch (bug.mode) {
    case 'idle':
      if (aware) enter(bug, 'notice')
      else wander(bug, dt)
      return 0
    case 'notice':
      turn(body, -away(body.position).x, -away(body.position).z, dt)
      if (bug.time > 0.35) {
        bug.side = Math.random() < 0.5 ? -1 : 1
        enter(bug, 'stalk')
      }
      return 0
    case 'stunned': {
      const left = Math.max(0, 1 - bug.time / 0.35)
      move(body, bug.knock.x * left, bug.knock.z * left, dt)
      // A Null Pointer that has been hit slips away at once.
      if (bug.time > 0.35) enter(bug, !aware ? 'idle' : kind.id === 'null' ? 'fade' : 'stalk')
      return 0
    }
    case 'block': {
      const left = Math.max(0, 1 - bug.time / 0.35)
      move(body, bug.knock.x * left, bug.knock.z * left, dt)
      if (bug.time > 0.45) enter(bug, 'windup')
      return 0
    }
    case 'retreat': {
      const { x, z } = away(body.position)
      move(body, x * 2.5, z * 2.5, dt)
      turn(body, -x, -z, dt)
      if (bug.time > 1) enter(bug, 'stalk')
      return 0
    }
    default:
      return tricks[kind.id](bug, dt)
  }
}

function wander(bug: Bug, dt: number) {
  bug.rest -= dt
  if (bug.rest > 0) return
  const { body, goal, home } = bug
  const gx = goal.x - body.position.x
  const gz = goal.z - body.position.z
  const remaining = Math.hypot(gx, gz)
  if (remaining < 0.15 || bug.rest < -4) {
    const angle = Math.random() * Math.PI * 2
    goal.set(home.x + Math.cos(angle) * ROAM, 0, home.z + Math.sin(angle) * ROAM)
    bug.rest = 0.5 + Math.random() * 2
  } else {
    move(body, (gx / remaining) * 1.2, (gz / remaining) * 1.2, dt)
    turn(body, gx, gz, dt, 8)
  }
}

/** Hurts the player if `body` is touching them. Returns the hearts lost. */
function bite(bug: Bug, hearts = 1) {
  const { body } = bug
  const { x, z } = body.position
  if (combat.air >= JUMPED || away(body.position).distance > bugRadius(bug) + PLAYER_REACH) return 0
  if (!bumpPlayer(x, z)) return 0
  bug.lift = 0
  enter(bug, 'retreat')
  return hearts
}

/** A dash in a straight line, aimed when the windup ends. */
function dash(bug: Bug, dt: number, speed: number, seconds: number, hearts = 1) {
  const b = bug.body
  move(b, bug.target.x * speed, bug.target.z * speed, dt)
  if (bug.time > seconds) {
    bug.attacks++
    enter(bug, 'tired')
  }
  return bite(bug, hearts)
}

const tricks: Record<BugKind['id'], (bug: Bug, dt: number) => number> = {
  null(bug, dt) {
    const b = bug.body
    const { x, z, distance } = away(b.position)
    if (bug.mode !== 'attack' && bug.mode !== 'tired') turn(b, -x, -z, dt)
    if (bug.mode === 'stalk') {
      if (distance > 2) move(b, -x * 2.4, -z * 2.4, dt)
      if (bug.time > 1.1) enter(bug, 'fade')
    } else if (bug.mode === 'fade') {
      if (bug.time > 0.45) enter(bug, 'hidden')
    } else if (bug.mode === 'hidden') {
      if (bug.time > 0.6) {
        b.position.set(player.x - Math.sin(combat.heading) * 2.1, 0, player.z - Math.cos(combat.heading) * 2.1)
        resolveObstacles(b.position)
        leaveSafeZones(b.position)
        const now = away(b.position)
        b.heading = Math.atan2(-now.x, -now.z)
        enter(bug, 'windup')
      }
    } else if (bug.mode === 'windup') {
      if (bug.time > 0.7) {
        bug.target.set(-x, 0, -z)
        enter(bug, 'attack')
      }
    } else if (bug.mode === 'attack') return dash(bug, dt, 8, 0.4)
    else if (bug.time > 1.2) enter(bug, 'stalk')
    return 0
  },

  race(bug, dt) {
    const b = bug.body
    const { x, z, distance } = away(b.position)
    // It cannot wait its turn: a second sting follows the first almost at once.
    const again = bug.attacks % 2 === 1
    if (bug.mode === 'stalk') {
      bug.attacks = 0
      // Races around the player, always facing them.
      const inward = MathUtils.clamp((distance - 3.2) * 2.5, -4, 4)
      move(b, -x * inward - z * bug.side * 6, -z * inward + x * bug.side * 6, dt)
      turn(b, -x, -z, dt)
      if (bug.time > 1.3 && distance < 5) {
        bug.side = -bug.side
        enter(bug, 'windup')
      }
    } else if (bug.mode === 'windup') {
      // Aims for where the player is about to be, then commits.
      const wait = again ? 0.4 : 0.65
      if (bug.time < wait - 0.12) {
        const ax = player.x + combat.vx * 0.25 - b.position.x
        const az = player.z + combat.vz * 0.25 - b.position.z
        const length = Math.hypot(ax, az) || 1
        bug.target.set(ax / length, 0, az / length)
      }
      turn(b, bug.target.x, bug.target.z, dt, 18)
      if (bug.time > wait) enter(bug, 'attack')
    } else if (bug.mode === 'attack') {
      const hearts = dash(bug, dt, 11, 0.42)
      // `dash` has just counted this sting. After the first, go straight into the second.
      if (!hearts && !again && bug.attacks % 2 === 1) enter(bug, 'windup')
      return hearts
    } else if (bug.time > 1.4) enter(bug, 'stalk')
    return 0
  },

  segfault(bug, dt) {
    const b = bug.body
    const { x, z, distance } = away(b.position)
    // Every other pounce lands one step to the side.
    const misses = bug.attacks % 2 === 0
    if (bug.mode !== 'tired') turn(b, -x, -z, dt)
    if (bug.mode === 'stalk') {
      const side = Math.floor(bug.time / 0.55) % 2 ? bug.side : -bug.side
      const closing = distance > 3.2 ? 2.6 : 0
      move(b, -x * closing - z * side * 3.6, -z * closing + x * side * 3.6, dt)
      if (bug.time > 1.1 && distance < 5) enter(bug, 'windup')
    } else if (bug.mode === 'windup') {
      if (bug.time < 0.45) {
        const step = misses ? 1.5 * bug.side : 0
        // Just short of the player, so that a hit knocks the two of them apart.
        const short = Math.min(0.35, distance)
        bug.target.set(player.x + x * short - z * step, 0, player.z + z * short + x * step)
      } else if (bug.time > 0.65) enter(bug, 'attack')
    } else if (bug.mode === 'attack') {
      const left = Math.max(dt, 0.5 - bug.time)
      move(b, (bug.target.x - b.position.x) / left, (bug.target.z - b.position.z) / left, dt)
      bug.lift = Math.max(0, Math.sin((bug.time / 0.5) * Math.PI)) * 1.3
      if (bug.time >= 0.5) {
        bug.lift = 0
        bug.attacks++
        enter(bug, 'tired')
        return bite(bug)
      }
    } else if (bug.time > 1.5) enter(bug, 'stalk')
    return 0
  },

  leak(bug, dt) {
    const b = bug.body
    const { x, z, distance } = away(b.position)
    if (bug.mode === 'stalk' || bug.mode === 'attack') {
      bug.leaked += dt
      if (bug.leaked > 0.7) {
        bug.leaked = 0
        dropPuddle(b.position.x, b.position.z, 0.75 * bug.size)
      }
    }
    if (bug.mode === 'stalk') {
      turn(b, -x, -z, dt)
      move(b, -x * 2.5, -z * 2.5, dt)
      if (bug.time > 0.6 && distance < bugRadius(bug) + 1.9) enter(bug, 'windup')
    } else if (bug.mode === 'windup') {
      turn(b, -x, -z, dt)
      if (bug.time > 0.6) {
        bug.target.set(-x, 0, -z)
        enter(bug, 'attack')
      }
    } else if (bug.mode === 'attack') return dash(bug, dt, 6, 0.45, bug.size > 1.7 ? 2 : 1)
    else if (bug.time > 0.9) enter(bug, 'stalk')
    return 0
  },
}
