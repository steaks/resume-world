import { MathUtils, Vector3 } from 'three'
import { combat } from './combat'
import { court, playerPosition } from './world'

const { lerp } = MathUtils

export const BASELINE = 4.4
/** Where a racket meets the ball, relative to the feet of the one holding it: ahead, out to the right, and up. */
export const REACH = { ahead: 0.25, right: 1.05, up: 0.72 }
/** Fraction of a shot at which the ball bounces. */
const BOUNCE = 0.7
/** The fewest and most returns it takes to win. Each rally picks its own number, and nobody says what it is. */
const FEWEST = 5
export const MOST = 8
const SERVE_SECONDS = 1.1
/** How far from the ball the player can hit it. */
const PLAYER_REACH = 1.35
/** Fraction of a shot after which the player can hit it: once it has bounced. */
const EARLIEST = 0.75
/** The opponent aims at least this far from the player, so that nobody wins by standing still. */
const RUN = 1.7

/** Height of the ball, `p` of the way through a shot. Past 1, nobody has hit it. */
export function ballHeight(p: number, from = REACH.up) {
  if (p > 1) return Math.max(0.13, REACH.up - 0.5 * (p - 1) - 4 * (p - 1) ** 2)
  const fall = p / BOUNCE
  const rise = (p - BOUNCE) / (1 - BOUNCE)
  return p < BOUNCE
    ? lerp(from, 0.2, fall) + 4.6 * fall * (1 - fall)
    : lerp(0.2, REACH.up, rise) + 0.8 * rise * (1 - rise)
}

/** From the last ball to the question of another match. */
export const OVER_SECONDS = 1.6

/** The player's match. Positions are relative to the middle of the net. */
export const match = {
  /** Which side the player is on: -1 left, 1 right, 0 not playing. */
  side: 0,
  /** waiting (for the player to step on court) -> serve -> incoming (to the player) -> returning -> incoming ... -> over */
  state: 'waiting' as 'waiting' | 'serve' | 'incoming' | 'returning' | 'over',
  time: 0,
  /** Length of the current shot. */
  seconds: 1,
  from: new Vector3(),
  to: new Vector3(),
  ball: new Vector3(),
  /** Balls the player has returned in this rally. */
  count: 0,
  /** Returns that win this rally. */
  toWin: MOST,
  won: false,
  /** Where along the baseline the opponent last hit the ball. */
  opponentZ: 0,
  /** Whether the player has ever returned one, and so knows how. */
  learned: false,
}

const enter = (state: (typeof match)['state']) => {
  match.state = state
  match.time = 0
  if (state === 'serve') match.toWin = MathUtils.randInt(FEWEST, MOST)
}

function shoot(state: 'incoming' | 'returning', x: number, z: number) {
  match.from.copy(match.ball)
  match.to.set(x, 0, z)
  // Every return makes the rally a little faster.
  match.seconds = 1.5 - 0.05 * match.count
  enter(state)
}

const between = (a: number, b: number) => lerp(a, b, Math.random())

/** Sends the ball to a spot the player has to run to. */
function shootAtPlayer() {
  let x = 0
  let z = 0
  for (let tries = 0; tries < 20; tries++) {
    x = match.side * between(1.7, 3.8)
    z = between(-1.7, 1.7)
    if (Math.hypot(playerPosition.x - court.x - x, playerPosition.z - court.z - z) > RUN) break
  }
  shoot('incoming', x, z)
}

/** Takes the place of the player on this side, or plays on in it. */
export function joinMatch(side: number) {
  match.side = side
  match.count = 0
  match.opponentZ = 0
  enter('waiting')
}

export function leaveMatch() {
  match.side = 0
}

/** Starts when the player steps on court, and ends when they walk away. */
function watchPlayer() {
  const x = playerPosition.x - court.x
  const z = playerPosition.z - court.z
  if (match.state === 'waiting' || match.state === 'over') {
    const ready = Math.abs(z) < 2.1 && Math.abs(x) < 4.6 && Math.sign(x) === match.side
    if (match.state === 'waiting' && ready) enter('serve')
    // Running a little way off after the last ball is not leaving.
    else if (Math.abs(z) > 7 || Math.abs(x) > 9) match.side = 0
  } else if (Math.abs(z) > 3.2 || Math.abs(x) > 6 || Math.sign(x) !== match.side) match.side = 0
}

/** Moves the match on. Says what just happened. At the end it is time to `ask` about another. */
export function stepMatch(dt: number): 'hit' | 'missed' | 'won' | 'ask' | null {
  const m = match
  if (m.side !== 0) watchPlayer()
  if (m.side === 0) return null
  m.time += dt
  const p = m.time / m.seconds
  if (m.state === 'waiting') {
    m.ball.set(-m.side * (BASELINE - REACH.ahead), REACH.up, 0)
    return null
  }
  if (m.state === 'serve') {
    const toss = Math.max(0, 1 - (SERVE_SECONDS - m.time) / 0.6)
    m.ball.set(-m.side * (BASELINE - REACH.ahead), REACH.up + Math.sin(toss * Math.PI) * 1.2, m.opponentZ)
    if (m.time < SERVE_SECONDS) return null
    m.ball.y = REACH.up
    shootAtPlayer()
    return 'hit'
  }
  if (m.state === 'over') {
    // The match waits here for an answer. See `joinMatch` and `leaveMatch`.
    return m.time > OVER_SECONDS ? 'ask' : null
  }

  m.ball.set(lerp(m.from.x, m.to.x, p), ballHeight(p, m.from.y), lerp(m.from.z, m.to.z, p))
  if (m.state === 'incoming') {
    const away = Math.hypot(playerPosition.x - court.x - m.ball.x, playerPosition.z - court.z - m.ball.z)
    if (combat.swinging && p > EARLIEST && away < PLAYER_REACH) {
      m.count++
      m.learned = true
      shoot('returning', -m.side * (BASELINE - REACH.ahead), between(-0.85, 0.85))
      return 'hit'
    }
    if (p > 1.3) {
      m.won = false
      enter('over')
      return 'missed'
    }
  } else if (m.count >= m.toWin) {
    // The opponent goes the wrong way for this one.
    if (p > 1.3) {
      m.won = true
      enter('over')
      return 'won'
    }
  } else if (p >= 1) {
    m.opponentZ = m.to.z
    m.ball.set(m.to.x, REACH.up, m.to.z)
    shootAtPlayer()
    return 'hit'
  }
  return null
}
