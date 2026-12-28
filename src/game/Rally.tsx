import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3, type Group, type Mesh, type Sprite, type SpriteMaterial } from 'three'
import { play } from '../audio'
import { npcs } from '../data/npcs'
import { useGame } from '../store'
import { Villager } from './characters'
import { burst } from './party'
import { Bubble } from './Npcs'
import { labelTexture } from './labels'
import { Ball, Post, Ring } from './shapes'
import { ballHeight, BASELINE, match, MOST, OVER_SECONDS, REACH, stepMatch } from './tennis'
import { toon } from './toon'
import { court, courtPlayers, floorHeight, npcPositions, playerPosition } from './world'

const { lerp, smoothstep } = MathUtils

/** Seconds from one hit to the next, when the two of them play each other. */
const SHOT_SECONDS = 1.3
/** Seconds to take up a new place when the player joins or leaves. */
const CHANGE_SECONDS = 0.6
/** How close to their end of the court the player can talk to them. */
const TALK_REACH = 2.6
/** Where a player waits while someone has their place, relative to the net. */
const BENCH = { x: 5.8, z: -2.6 }

/** Players take turns, so shot `n` is hit by player `n % 2`. This is how far along the baseline it is hit. */
const aim = (n: number) => Math.sin(n * 2.4) * 0.85

/** The first plays from the left, the second from the right. */
const players = [
  { id: 'deuce', side: -1, band: '#e0392b' },
  { id: 'addie', side: 1, band: '#2f63c9' },
].map((p) => ({ ...p, look: npcs.find((n) => n.id === p.id)!.look }))

/** Hangs down from the hand that holds it. */
export function Racket() {
  return (
    <group position-y={-0.36}>
      <Post color="#3b4552" at={[0, -0.12, 0]} r={0.03} h={0.3} sides={8} />
      <group position-y={-0.47} rotation-y={Math.PI / 2} scale={[0.85, 1.1, 1]}>
        <Ring color="#e0392b" r={0.2} tube={0.03} />
        <mesh>
          <circleGeometry args={[0.2, 18]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.55} side={2} depthWrite={false} />
        </mesh>
      </group>
    </group>
  )
}

/** Where a player should be, and the seconds since their last hit and until their next. */
function plan(index: number, clock: number) {
  const { side } = players[index]
  if (match.side === side) return { x: side * BENCH.x, z: BENCH.z, since: 9, until: 9, benched: true }
  const x = side * BASELINE
  const stand = side * REACH.right
  if (match.side === 0) {
    const now = clock / SHOT_SECONDS
    // This player's last shot, and progress from it to their next one.
    const last = Math.floor((now - index) / 2) * 2 + index
    const progress = (now - last) / 2
    const since = progress * 2 * SHOT_SECONDS
    const z = stand + lerp(aim(last), aim(last + 2), smoothstep(progress, 0.15, 0.85))
    return { x, z, since, until: 2 * SHOT_SECONDS - since, benched: false }
  }
  const { state, time, seconds, opponentZ, to, count, toWin } = match
  let z = opponentZ
  let since = 9
  let until = 9
  if (state === 'serve') until = 1.1 - time
  else if (state === 'incoming') since = time
  else if (state === 'returning') {
    // The last ball of a match goes where they are not.
    const guess = count >= toWin ? -Math.sign(to.z || 1) * 1.1 : to.z
    z = lerp(opponentZ, guess, smoothstep(time / seconds, 0.1, 0.8))
    if (time < seconds) until = seconds - time
    else since = time - seconds
  }
  return { x, z: stand + z, since, until, benched: false }
}

function Player({ index }: { index: number }) {
  const { id, side, look, band } = players[index]
  const met = useGame((s) => s.met.includes(id))
  const root = useRef<Group>(null)
  const change = useRef({ benched: false, time: CHANGE_SECONDS, x: side * BASELINE, z: 0 })
  useFrame(({ clock }, frameDt) => {
    const r = root.current!
    const c = change.current
    const dt = Math.min(frameDt, 0.05)
    const { x, z, since, until, benched } = plan(index, clock.elapsedTime)
    if (benched !== c.benched) Object.assign(c, { benched, time: 0, x: r.position.x, z: r.position.z })
    c.time += dt
    const moved = smoothstep(c.time, 0, CHANGE_SECONDS)
    const before = r.position.clone()
    r.position.x = lerp(c.x, x, moved)
    r.position.z = lerp(c.z, z, moved)
    const speed = dt ? Math.hypot(r.position.x - before.x, r.position.z - before.z) / dt : 0
    const step = Math.sin(clock.elapsedTime * 13) * Math.min(0.6, speed * 0.25)
    r.position.y = (benched ? 0 : 0.08) + Math.abs(step) * 0.08
    // Everyone jumps for joy when the player wins.
    if (match.side && match.state === 'over' && match.won) {
      // Five jumps, landing as the question is asked.
      const p = Math.min(1, match.time / OVER_SECONDS)
      r.position.y += Math.abs(Math.sin(p * 5 * Math.PI)) * 0.35
    }

    // Draw back, swing through the ball, then return to the ready position. In seconds around the hit.
    const back = smoothstep(until, 0.12, 0.5)
    let turn = lerp(-2.3, -0.4, back)
    if (until < 0.12) turn = lerp(-2.3, -1.3, 1 - until / 0.12)
    else if (since < 0.16) turn = lerp(-1.3, 0.5, since / 0.16)
    else if (since < 0.6) turn = lerp(0.5, -0.4, smoothstep(since, 0.16, 0.6))
    // The body does a third of the turning, and the arm the rest.
    r.rotation.y = -side * (benched ? Math.PI / 4 : Math.PI / 2) + turn / 3
    const arm = r.getObjectByName('arm0')!
    arm.rotation.set(benched ? -0.3 : -1.35, (turn * 2) / 3, 0, 'YXZ')
    r.getObjectByName('arm1')!.rotation.x = (benched ? 0 : -0.5) - step * 0.5
    r.getObjectByName('leg0')!.rotation.x = step
    r.getObjectByName('leg1')!.rotation.x = -step

    // Speech bubbles face the camera, whichever way the speaker turns.
    const bubble = r.getObjectByName('bubble')
    if (bubble) bubble.rotation.y = -r.rotation.y

    const position = npcPositions.get(id)!
    position.set(court.x + r.position.x, 0, court.z + r.position.z)
    const { phase, nearbyNpc, setNearbyNpc } = useGame.getState()
    // From the middle of where they run, so that they do not keep running out of earshot.
    const dx = playerPosition.x - court.x - side * BASELINE
    const dz = playerPosition.z - court.z - side * REACH.right
    const near = Math.hypot(dx, dz) < TALK_REACH
    // Nobody chats during a match.
    if (near && match.side === 0) {
      if (!nearbyNpc && phase === 'playing') setNearbyNpc(id)
    } else if (nearbyNpc === id) setNearbyNpc(null)

    // On court, they are solid as far as they run.
    Object.assign(courtPlayers[index], {
      x: court.x + side * (benched ? BENCH.x : BASELINE),
      z: court.z + (benched ? BENCH.z : side * REACH.right),
      halfD: benched ? 0.35 : 1.15,
    })
  })
  return (
    <group ref={root} position-x={side * BASELINE}>
      {look.kind !== 'duck' && <Villager look={look} holding={<Racket />} />}
      {!met && (
        <group name="bubble" position-y={2.25}>
          <Bubble />
        </group>
      )}
      <mesh material={toon(band)} position={[0, 1.42, 0]} rotation-x={Math.PI / 2 - 0.12}>
        <torusGeometry args={[0.325, 0.035, 8, 24]} />
      </mesh>
    </group>
  )
}

const demoBall = new Vector3()

/** Two players in a rally that never ends, until the player takes over from one of them. Centred on the net. */
export function Rally() {
  const ball = useRef<Group>(null)
  const change = useRef({ playing: false, time: CHANGE_SECONDS, from: new Vector3() })
  useFrame(({ clock }, frameDt) => {
    const dt = Math.min(frameDt, 0.05)
    if (useGame.getState().phase === 'playing') {
      const event = stepMatch(dt)
      if (event === 'hit') play('pock', match.count / MOST)
      else if (event === 'missed') play('thud', 0.5)
      else if (event === 'ask') useGame.getState().offerRematch()
      else if (event === 'won') {
        play('cheer')
        burst(playerPosition.x, floorHeight(playerPosition.x, playerPosition.z) + 1.5, playerPosition.z)
        useGame.getState().winMatch()
      }
    }

    const now = clock.elapsedTime / SHOT_SECONDS
    const shot = Math.floor(now)
    const p = now - shot
    const { side } = players[shot % 2]
    demoBall.set(side * (BASELINE - REACH.ahead) * (1 - 2 * p), ballHeight(p), lerp(aim(shot), aim(shot + 1), p))

    const c = change.current
    const playing = match.side !== 0
    if (playing !== c.playing) {
      c.playing = playing
      c.time = 0
      c.from.copy(ball.current!.position)
    }
    c.time += dt
    ball.current!.position.lerpVectors(c.from, playing ? match.ball : demoBall, smoothstep(c.time, 0, CHANGE_SECONDS))
  })
  return (
    <>
      {players.map((_, i) => (
        <Player key={i} index={i} />
      ))}
      <group ref={ball}>
        <Ball color="#d9f23c" r={0.13} />
      </group>
      <Target />
      <Score />
      <Invitation />
    </>
  )
}

/** Marks where the ball will come down to the player. The outer ring closes in on the moment to swing. */
function Target() {
  const root = useRef<Group>(null)
  const closing = useRef<Mesh>(null)
  const hint = useRef<Sprite>(null)
  const touch = useGame((s) => s.touch)
  useFrame(() => {
    const { side, state, time, seconds, to, learned } = match
    const p = time / seconds
    root.current!.visible = side !== 0 && state === 'incoming' && p < 1.15
    root.current!.position.set(to.x, 0.12, to.z)
    closing.current!.scale.setScalar(1 + 2.2 * Math.max(0, 1 - p))
    hint.current!.visible = !learned && p > 0.6
  })
  return (
    <group ref={root} visible={false}>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.5, 28]} />
        <meshBasicMaterial color="#ffd23f" transparent opacity={0.55} depthWrite={false} />
      </mesh>
      <mesh ref={closing} rotation-x={-Math.PI / 2} position-y={0.01}>
        <ringGeometry args={[0.5, 0.58, 32]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} depthWrite={false} />
      </mesh>
      <sprite ref={hint} position-y={2.6} scale={[6.4, 1, 1]} renderOrder={10}>
        <spriteMaterial map={labelTexture(touch ? 'Swing!' : 'Press F!')} transparent depthTest={false} />
      </sprite>
    </group>
  )
}

/** The number of returns, over the net. */
function Score() {
  const sprite = useRef<Sprite>(null)
  const pop = useRef({ count: 0, size: 1 })
  useFrame((_, dt) => {
    const s = sprite.current!
    const c = pop.current
    s.visible = match.side !== 0 && match.count > 0
    if (c.count !== match.count) {
      c.count = match.count
      c.size = 1.7
      ;(s.material as SpriteMaterial).map = labelTexture(String(match.count))
    }
    c.size = MathUtils.damp(c.size, 1, 8, dt)
    s.scale.set(10.24 * c.size, 1.6 * c.size, 1)
  })
  return (
    <sprite ref={sprite} position={[0, 2.5, 0]} visible={false} renderOrder={10}>
      <spriteMaterial map={labelTexture('1')} transparent depthTest={false} />
    </sprite>
  )
}

/** A spot that beats gently on the player's side of the court, asking to be stood on. */
function Invitation() {
  const ring = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    ring.current!.visible = match.side !== 0 && match.state === 'waiting'
    ring.current!.position.x = match.side * 2.4
    ring.current!.scale.setScalar(1 + Math.sin(clock.elapsedTime * 4) * 0.15)
  })
  return (
    <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.12} visible={false}>
      <ringGeometry args={[0.42, 0.58, 32]} />
      <meshBasicMaterial color="#ffd23f" transparent opacity={0.95} depthWrite={false} />
    </mesh>
  )
}
