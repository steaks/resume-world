import type { Vector3 } from 'three'

/**
 * Cliff's wall. Like the highway, it stands alone in the sea. The player moves flat against it: x is along the wall,
 * and y is the height of their feet. The holds are on a grid. An arrow moves one place that way. Reaching for a place
 * with no hold wastes a moment. There is one way up, and there are dead ends. Rocks fall all the time, and most kinds
 * knock whoever they hit back down a little.
 */
export const wall = { x: 0, z: 450, halfW: 6.1 }
/** How far in front of the wall the player hangs. */
const CLEARANCE = 0.62
export const onWall = (z: number) => z > 380

export type Way = 'left' | 'up' | 'right' | 'down'
const places: Record<Way, [columns: number, rows: number]> = { left: [-1, 0], up: [0, 1], right: [1, 0], down: [0, -1] }

/**
 * The wall from the top down: o is a hold. The two rows at the bottom teach
 * every direction, with a detour down around a pillar. Then the puzzle starts. Holds next to each other are linked, so
 * a change can easily open a second way up.
 */
const map = [
  'o......',
  'o......',
  'ooo.o.o',
  '..o.ooo',
  'o.oo..o',
  'o..oo.o',
  'ooo.ooo',
  '..oo..o',
  'oo.oooo',
  'o.oo...',
  'ooo.ooo',
  'o....o.',
  'oo...o.',
  '.oo.ooo',
  'o.o.o..',
  'o.o.ooo',
  'o.o.o.o',
  'ooooo.o',
  'o....oo',
  '..oooo.',
  '..o.oo.',
]
const LEFTMOST = -3
/** Rows with arrows, and with the next hold lit up. */
const TAUGHT = 2
const ROW = 1.5
const COLUMN = 1.5
/** From the last hold up to the top, through the hole. */
const LAST_STEP = 3
export const GROUND = 1

const place = (column: number, row: number, extra = 0) => ({
  column,
  row,
  x: column * COLUMN,
  y: GROUND + row * ROW + extra,
})
export const holds = map.flatMap((line, i) =>
  [...line].flatMap((c, j) => (c === 'o' ? [place(j + LEFTMOST, map.length - i)] : [])),
)
const summit = place(holds[0].column, map.length + 1, LAST_STEP - ROW)
/** Everywhere the player can be: the crash mat, the holds, and the top. */
export const stops = [place(-1, 0), ...holds, summit]
const LAST = stops.length - 1
export const TOP = summit.y
/** What the player has come for is up here. */
export const prize = { x: summit.x, z: -2.7 }
/** A gap in the top of the cliff, to climb up through. */
export const hole = { x: summit.x, halfW: 1.2, back: -1.8, bottom: TOP - 1.5 }

/** A pillar stands to the right of this hold, and a rock hangs over it. That is why the way on is down. */
export const corner = place(1, 2)

/** Leaps get quicker with every grab in a row, up to a point. */
const LEAP = { slow: 0.27, fast: 0.15, grabs: 15 }
/** Keeping a direction held down carries on, but more slowly than pressing again. */
const HELD_SECONDS = 0.14
/** Two keys are never pressed at quite the same moment, so a wrong press only counts after this. */
const DOUBT_SECONDS = 0.06
const SLIP_SECONDS = 0.5
const SLIP_DEPTH = 0.55
/** Falling speeds up by this much a second. */
const GRAVITY = 30
const STUNNED_SECONDS = 0.5
const PARTY_SECONDS = 1.5
/**
 * Falling rocks. Small ones are quick but only make the player slip. The others knock them down by some rows, and the
 * bigger the rock, the slower and the worse. `share` is how many out of 1 are of that kind.
 */
export const rockKinds = {
  stone: { size: 0.58, speed: 6, rows: 2, share: 0.4 },
  pebble: { size: 0.36, speed: 7.5, rows: 0, share: 0.42 },
  boulder: { size: 0.98, speed: 4.6, rows: 4, share: 0.18 },
}
export type RockKind = keyof typeof rockKinds
/** They start this far up, out of sight. The time between them shrinks from `rare` to `often` on the way up. */
const ROCKS = { above: 11, rare: 1.5, often: 0.9, aimed: 0.15 }
export const MOST_ROCKS = 8
/** After a fall, nothing hits the player for this long. */
const SPARED_SECONDS = 2.5

export const climber = {
  x: stops[0].x,
  y: GROUND,
  /** Out from the wall. Only changes when stepping onto the top. */
  z: CLEARANCE,
  mode: 'standing' as 'standing' | 'hanging' | 'leaping' | 'slipping' | 'falling',
  time: 0,
  /** Index in `stops` of where they are, or are on their way to. */
  at: 0,
  from: { x: stops[0].x, y: GROUND },
  /** Length of the current leap. */
  seconds: LEAP.slow,
  /** Every hold grabbed on this attempt. */
  passed: new Set<number>(),
  /** New holds grabbed without slipping. */
  combo: 0,
  /** The direction held down now. */
  held: null as Way | null,
  /** A press that has not been acted on, and the time since. */
  pressed: null as Way | null,
  since: 0,
  /** Which hand goes up next. */
  hand: 0,
  speed: 0,
  /** Those on their way down. `look` is a random number, to make each one a little different. */
  rocks: [] as { kind: RockKind; column: number; x: number; y: number; look: number; aimed: boolean; spent: boolean }[],
  nextRock: ROCKS.rare,
  spared: 0,
  /** Seconds since the first leap. */
  clock: 0,
  found: false,
}

function reset() {
  Object.assign(climber, {
    x: stops[0].x,
    y: GROUND,
    z: CLEARANCE,
    mode: 'standing',
    time: 0,
    at: 0,
    combo: 0,
    passed: new Set(),
    pressed: null,
    rocks: [],
    nextRock: 2,
    spared: 0,
    clock: 0,
    found: false,
  })
}

export function startClimb(player: Vector3) {
  reset()
  player.set(wall.x + climber.x, climber.y, wall.z + climber.z)
}

/** The stop one place that way, or -1 if there is no hold there or the pillar is in between. */
export function reach(at: number, way: Way) {
  const { column, row } = stops[at]
  const [columns, rows] = places[way]
  const beside = columns !== 0 && row === corner.row && Math.min(column, column + columns) === corner.column
  return beside ? -1 : stops.findIndex((s) => s.column === column + columns && s.row === row + rows)
}

/** For each stop, how to go on from there by the shortest way to the top. Worked out backwards from the top. */
const onward = new Map<number, { to: number; way: Way }>()
const queue = [LAST]
for (const to of queue) {
  for (const way of Object.keys(places) as Way[]) {
    stops.forEach((_, from) => {
      if (from === LAST || onward.has(from) || reach(from, way) !== to) return
      onward.set(from, { to, way })
      queue.push(from)
    })
  }
}

/** The way on from here. Null at the top. */
export function nextStop() {
  const next = onward.get(climber.at)
  return next ? { ...stops[next.to], way: next.way } : null
}
/** After the lesson, finding the way is up to the player. */
export const isLesson = () => stops[climber.at].row <= TAUGHT

/** How many moves it takes to get into another column. */
const escape = stops.map((start, from) => {
  const seen = [from]
  const moves = new Map([[from, 0]])
  for (const at of seen) {
    if (stops[at].column !== start.column) return moves.get(at)!
    for (const way of Object.keys(places) as Way[]) {
      const to = reach(at, way)
      if (to < 0 || moves.has(to)) continue
      moves.set(to, moves.get(at)! + 1)
      seen.push(to)
    }
  }
  return Infinity
})

export type RockEvent = 'loose' | 'broken' | 'hit' | 'grazed'

function dropRock() {
  const c = climber
  const { column } = stops[c.at]
  const roll = Math.random()
  const { stone, pebble } = rockKinds
  const kind = roll < stone.share ? 'stone' : roll < stone.share + pebble.share ? 'pebble' : 'boulder'
  // Only one at a time comes straight at them, only if one move gets them out of the way, and never on the mat.
  const dodging = c.rocks.some((rock) => rock.aimed)
  const aimed = !dodging && c.at > 0 && escape[c.at] === 1 && Math.random() < ROCKS.aimed
  // While they have one to dodge, the columns beside them stay clear.
  const others = [...map[0]].map((_, i) => i + LEFTMOST).filter((k) => Math.abs(k - column) > (dodging ? 1 : 0))
  const target = aimed ? column : others[Math.floor(Math.random() * others.length)]
  c.rocks.push({ kind, column: target, x: target * COLUMN, y: c.y + ROCKS.above, look: Math.random(), aimed, spent: false })
}

/** Moves the falling rocks on, and lets go of new ones. */
export function stepRocks(dt: number): RockEvent[] {
  const c = climber
  const events: RockEvent[] = []
  c.spared = Math.max(0, c.spared - dt)
  if (c.found) {
    c.rocks = []
    return events
  }
  const dropping = !isLesson() && c.mode !== 'falling'
  if (dropping) c.nextRock -= dt
  if (dropping && c.nextRock <= 0 && c.rocks.length < MOST_ROCKS) {
    dropRock()
    c.nextRock = (ROCKS.rare + (ROCKS.often - ROCKS.rare) * Math.min(1, c.y / TOP)) * (0.7 + Math.random() * 0.6)
    events.push('loose')
  }
  for (const rock of c.rocks) {
    const { size, speed, rows } = rockKinds[rock.kind]
    rock.y -= speed * dt
    const near = Math.abs(rock.x - c.x) < 0.45 + size * 0.4 && Math.abs(rock.y - c.y - 0.9) < 0.35 + size
    if (!near || rock.spent || c.mode === 'falling' || c.spared > 0) continue
    rock.spent = true
    rock.aimed = false
    if (rows > 0) {
      knockDown(rows)
      events.push('hit')
    } else {
      if (c.mode === 'hanging') enter('slipping')
      c.combo = 0
      events.push('grazed')
    }
  }
  // They break on the ground, or fall out of sight.
  c.rocks = c.rocks.filter((rock) => {
    if (rock.y < c.y - 1) rock.aimed = false
    if (rock.y > GROUND + 0.4 && rock.y > c.y - 14) return true
    if (rock.y > c.y - 12) events.push('broken')
    return false
  })
  return events
}

/** Falls about this many rows, and catches a hold they have used before. Near the bottom, falls to the mat. */
function knockDown(knocked: number) {
  const c = climber
  let best = Infinity
  let to = 0
  for (const i of c.passed) {
    const { x, y } = stops[i]
    const rows = (c.y - y) / ROW
    if (rows < knocked / 2) continue
    // Straight down looks best.
    const off = Math.abs(rows - knocked) + Math.abs(x - c.x) / COLUMN
    if (off < best) {
      best = off
      to = i
    }
  }
  c.at = c.y < GROUND + knocked * ROW ? 0 : to
  Object.assign(c, { from: { x: c.x, y: Math.max(c.y, stops[c.at].y + 0.1) }, speed: 0, combo: 0, pressed: null })
  c.y = c.from.y
  enter('falling')
}

const enter = (mode: (typeof climber)['mode']) => {
  climber.mode = mode
  climber.time = 0
}

/** Whichever way the push is mostly going. A thumb that wobbles a little off its line has not changed direction. */
function wayPushed(dx: number, dy: number): Way | null {
  if (Math.hypot(dx, dy) < 0.5) return null
  const { held } = climber
  const favour = held === 'left' || held === 'right' ? 1.4 : held ? 1 / 1.4 : 1
  if (Math.abs(dx) * favour >= Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'down' : 'up'
}

function readPush(dx: number, dy: number, dt: number) {
  const c = climber
  const way = wayPushed(dx, dy)
  c.since += dt
  if (way === c.held) return
  if (way) {
    c.pressed = way
    c.since = 0
  }
  c.held = way
}

export type ClimbEvent = 'leap' | 'back' | 'slip' | 'landed' | 'found' | 'done' | null

/** Moves the climb on. `dx` and `dy` are the direction being pushed. Says what just happened. */
export function stepClimb(player: Vector3, dx: number, dy: number, dt: number): ClimbEvent {
  readPush(dx, dy, dt)
  const event = advance(dt)
  player.set(wall.x + climber.x, climber.y, wall.z + climber.z)
  return event
}

function advance(dt: number): ClimbEvent {
  const c = climber
  c.time += dt
  if (c.found) return c.time > PARTY_SECONDS ? 'done' : null

  if (c.at > 0 || c.clock > 0) c.clock += dt
  const stop = stops[c.at]
  if (c.mode === 'leaping') {
    const p = Math.min(1, c.time / c.seconds)
    c.x = c.from.x + (stop.x - c.from.x) * p
    c.y = c.from.y + (stop.y - c.from.y) * p + Math.sin(p * Math.PI) * 0.25
    if (c.at === LAST) {
      // Up through the hole first, and then a step back onto the grass.
      const up = Math.min(1, p / 0.6)
      c.y = c.from.y + (stop.y + 0.2 - c.from.y) * up
      c.z = CLEARANCE + (prize.z - CLEARANCE) * Math.max(0, (p - 0.6) / 0.4)
    }
    if (p < 1) return null
    c.x = stop.x
    c.y = stop.y
    if (c.at === LAST) {
      c.found = true
      enter('standing')
      return 'found'
    }
    enter(c.at ? 'hanging' : 'standing')
  }
  if (c.mode === 'falling') {
    if (c.y > stop.y) {
      c.speed += GRAVITY * dt
      c.y = Math.max(stop.y, c.y - c.speed * dt)
      c.x = stop.x + ((c.from.x - stop.x) * (c.y - stop.y)) / (c.from.y - stop.y)
      c.time = 0
      return c.y === stop.y ? 'landed' : null
    }
    if (c.time < STUNNED_SECONDS) return null
    c.pressed = null
    c.spared = SPARED_SECONDS
    enter(c.at ? 'hanging' : 'standing')
  }
  if (c.mode === 'slipping') {
    // Loses their grip, and catches the same hold again.
    const p = Math.min(1, c.time / SLIP_SECONDS)
    c.y = stop.y - Math.sin(p * Math.PI) * SLIP_DEPTH
    if (p < 1) return null
    c.y = stop.y
    enter('hanging')
    // One slip should not lead to another.
    if (c.pressed && reach(c.at, c.pressed) < 0) c.pressed = null
  }

  const pressed = c.pressed
  const way = pressed ?? (c.time > HELD_SECONDS ? c.held : null)
  if (!way) return null
  const to = reach(c.at, way)
  if (to < 0) {
    if (!pressed || c.since < DOUBT_SECONDS) return null
    c.pressed = null
    // Nothing to slip from on the mat.
    if (c.at === 0) return null
    c.combo = 0
    enter('slipping')
    return 'slip'
  }
  const fresh = !c.passed.has(to)
  if (fresh) c.combo++
  c.passed.add(to)
  c.seconds = LEAP.slow + (LEAP.fast - LEAP.slow) * Math.min(1, c.combo / LEAP.grabs)
  if (to === LAST) c.seconds = 0.6
  c.hand = 1 - c.hand
  c.from = { x: c.x, y: c.y }
  c.at = to
  c.pressed = null
  enter('leaping')
  return fresh ? 'leap' : 'back'
}
