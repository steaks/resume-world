import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, type Group } from 'three'
import { Villager } from './characters'
import { Ball, Post, Ring } from './shapes'
import { toon } from './toon'

const { lerp, smoothstep } = MathUtils

/** Seconds from one hit to the next. */
const SHOT_SECONDS = 1.3
const BASELINE = 4.4
/** Where the racket meets the ball, relative to the player's feet: ahead, out to the right, and up. */
const REACH = { ahead: 0.25, right: 1.05, up: 0.72 }
/** Fraction of a shot at which the ball bounces. */
const BOUNCE = 0.7

/** Players take turns, so shot `n` is hit by player `n % 2`. This is how far along the baseline it is hit. */
const aim = (n: number) => Math.sin(n * 2.4) * 0.85

/** The first plays from the left, the second from the right. */
const players = [
  { side: -1, shirt: '#ffffff', hair: '#26190f', skin: '#8f5a3a', band: '#e0392b' },
  { side: 1, shirt: '#ffd23f', hair: '#d9722a', skin: '#f6c79b', band: '#2f63c9' },
]

function Racket() {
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

function Player({ index }: { index: number }) {
  const { side, shirt, hair, skin, band } = players[index]
  const root = useRef<Group>(null)
  useFrame(({ clock }) => {
    const r = root.current!
    const now = clock.elapsedTime / SHOT_SECONDS
    // This player's last shot, and progress from it to their next one.
    const last = Math.floor((now - index) / 2) * 2 + index
    const progress = (now - last) / 2
    const place = (p: number) => side * REACH.right + lerp(aim(last), aim(last + 2), smoothstep(p, 0.15, 0.85))
    r.position.z = place(progress)
    const speed = Math.abs(place(progress + 0.01) - place(progress)) * 100
    const step = Math.sin(clock.elapsedTime * 13) * Math.min(0.6, speed * 0.6)
    r.position.y = 0.08 + Math.abs(step) * 0.08

    // Draw back, swing through the ball, then return to the ready position. In seconds around the hit.
    const since = progress * 2 * SHOT_SECONDS
    const until = 2 * SHOT_SECONDS - since
    const back = smoothstep(until, 0.12, 0.5)
    let turn = lerp(-2.3, -0.4, back)
    if (until < 0.12) turn = lerp(-2.3, -1.3, 1 - until / 0.12)
    else if (since < 0.16) turn = lerp(-1.3, 0.5, since / 0.16)
    else if (since < 0.6) turn = lerp(0.5, -0.4, smoothstep(since, 0.16, 0.6))
    // The body does a third of the turning, and the arm the rest.
    r.rotation.y = -side * (Math.PI / 2) + turn / 3
    const arm = r.getObjectByName('arm0')!
    arm.rotation.set(-1.35, (turn * 2) / 3, 0, 'YXZ')
    r.getObjectByName('arm1')!.rotation.x = -0.5 - step * 0.5
    r.getObjectByName('leg0')!.rotation.x = step
    r.getObjectByName('leg1')!.rotation.x = -step
  })
  return (
    <group ref={root} position-x={side * BASELINE}>
      <Villager look={{ kind: 'villager', shirt, hair, skin }} holding={<Racket />} />
      <mesh material={toon(band)} position={[0, 1.42, 0]} rotation-x={Math.PI / 2 - 0.12}>
        <torusGeometry args={[0.325, 0.035, 8, 24]} />
      </mesh>
    </group>
  )
}

/** Two players in a rally that never ends. Centred on the net. */
export function Rally() {
  const ball = useRef<Group>(null)
  useFrame(({ clock }) => {
    const now = clock.elapsedTime / SHOT_SECONDS
    const shot = Math.floor(now)
    const p = now - shot
    const { side } = players[shot % 2]
    const fall = p / BOUNCE
    const rise = (p - BOUNCE) / (1 - BOUNCE)
    const height =
      p < BOUNCE
        ? lerp(REACH.up, 0.2, fall) + 4.6 * fall * (1 - fall)
        : lerp(0.2, REACH.up, rise) + 0.8 * rise * (1 - rise)
    ball.current!.position.set(side * (BASELINE - REACH.ahead) * (1 - 2 * p), height, lerp(aim(shot), aim(shot + 1), p))
  })
  return (
    <>
      {players.map((_, i) => (
        <Player key={i} index={i} />
      ))}
      <group ref={ball}>
        <Ball color="#d9f23c" r={0.13} />
      </group>
    </>
  )
}
