import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Vector2, type Group } from 'three'
import { landmarks } from '../data/landmarks'
import { Ball, Box, Post, Ring, Stone } from './shapes'
import { Sign } from './Sign'
import { toonRamp } from './toon'
import { groundHeight } from './world'

const [centreX, centreZ] = landmarks.find((l) => l.id === 'league')!.position

const GOLD = '#c8963e'
const PALE_GOLD = '#e3b85c'
const STONE = '#8b949c'
const DARK_STONE = '#66717e'
/** The stone wall of the well, from the outside at the bottom, over the top, to the inside: radius and height. */
const rim = [[1.82, -0.3], [1.68, 0.56], [1.3, 0.56]].map(([x, y]) => new Vector2(x, y))
const shaft = [[1.3, 0.56], [1.2, 0.08]].map(([x, y]) => new Vector2(x, y))
const relativeGround = (x: number, z: number) => groundHeight(centreX + x, centreZ + z) - groundHeight(centreX, centreZ)
/** Broken paving around the well: angle, distance, and size. */
const paving = Array.from({ length: 15 }, (_, i) => ({
  angle: ((i + 0.3 * Math.sin(i * 5)) / 15) * Math.PI * 2,
  far: 2.28 + 0.14 * Math.sin(i * 2.3),
  size: [0.62 + 0.12 * Math.sin(i * 3.1), 0.1, 0.8 + 0.12 * Math.sin(i * 1.7)] as [number, number, number],
}))
const SPARKS = 9

/** Each minion walks up, bonks the well a few times, and is blasted away. By then the next one is there. */
const WALK = 4.4
const BONK = 1.1
const BONKS = 3
const BLAST = 0.9
const BLASTED = WALK + BONK * BONKS
const PER_SIDE = 3
/** Seconds between two minions on the same side. The two sides take turns. */
const APART = 4
const ROUND = PER_SIDE * APART
/** How far from the middle they appear, and where they stop. */
const FROM = 5
const TO = 1.95
/** Where in a bonk the club lands, out of 1. */
const LANDS = 0.6

const minions = Array.from({ length: PER_SIDE * 2 }, (_, i) => ({ side: i % 2 ? 1 : -1, starts: i * (APART / 2) }))
const sinceStart = (t: number, starts: number) => (t - starts + ROUND) % ROUND

/** The club's angle: slowly back, then quickly down. */
function clubAngle(bonk: number) {
  if (bonk < 0.45) return -0.9 * (bonk / 0.45)
  if (bonk < LANDS) return -0.9 + 2.3 * ((bonk - 0.45) / (LANDS - 0.45))
  return 1.4 * (1 - (bonk - LANDS) / (1 - LANDS))
}

/** The crystal at the heart of a League of Legends base, in its well of light. Some very small minions are attacking it. */
export function Nexus() {
  const crystal = useRef<Group>(null)
  const gem = useRef<Group>(null)
  const sparks = useRef<Group>(null)
  const squad = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // How much of the last bonk and the last blast is still to be seen, from 1 down to 0.
    let jolt = 0
    let push = 0
    let pulse = 0
    minions.forEach(({ side, starts }, i) => {
      const age = sinceStart(t % ROUND, starts)
      const minion = squad.current!.children[i] as Group
      minion.visible = age < BLASTED + BLAST
      if (!minion.visible) return

      const walked = Math.min(1, age / WALK)
      const bonking = age > WALK && age < BLASTED
      const bonk = bonking ? ((age - WALK) / BONK) % 1 : 0
      const blast = Math.max(0, (age - BLASTED) / BLAST)
      const step = walked < 1 ? Math.sin(age * 11) : 0
      const x = side * (FROM + (TO - FROM) * walked + blast * 3)
      const z = 0.5 * side
      const ground = relativeGround(x, z) + 0.05
      minion.position.set(x, ground + Math.abs(step) * 0.07 + Math.sin(blast * Math.PI * 0.75) * 2.2, z)
      minion.rotation.set(0, side * -Math.PI * 0.5, 0)
      // Waddles along, and tumbles backwards through the air.
      minion.children[0].rotation.set(blast * -9, 0, step * 0.12)
      minion.scale.setScalar(Math.max(0.001, Math.min(1, age / 0.4) * (1 - blast ** 3)))
      minion.getObjectByName('arm')!.rotation.x = bonking ? clubAngle(bonk) : 0

      if (bonking && bonk > LANDS) {
        const left = 1 - (bonk - LANDS) / (1 - LANDS)
        if (left > jolt) {
          jolt = left
          push = -side
        }
      }
      if (blast > 0) pulse = Math.max(pulse, 1 - blast * 2.5)
    })

    const c = crystal.current!
    c.position.set(push * jolt * 0.09 * Math.cos(jolt * 14), Math.sin(t * 1.4) * 0.05, 0)
    c.rotation.set(0, Math.sin(t * 0.4) * 0.12, push * jolt * -0.05)
    gem.current!.scale.setScalar(1 + pulse * 0.1)
    // They drift up out of the pool, and fade by shrinking.
    sparks.current!.children.forEach((spark, i) => {
      const p = (t * 0.22 + i / SPARKS) % 1
      const a = i * 2.4 + p * 1.5
      spark.position.set(Math.cos(a) * 1.05, 0.2 + p * 2.6, Math.sin(a) * 1.05)
      spark.scale.setScalar(Math.max(0.001, Math.sin(p * Math.PI)))
    })
  })

  return (
    <group>
      {paving.map(({ angle, far, size }, i) => {
        const x = Math.cos(angle) * far
        const z = Math.sin(angle) * far
        return (
          <Box
            key={i}
            color={i % 3 ? '#8f9a98' : '#7c8987'}
            at={[x, relativeGround(x, z) + 0.01, z]}
            rotate={[0, -angle, 0]}
            size={size}
          />
        )
      })}
      <mesh castShadow receiveShadow>
        <latheGeometry args={[rim, 24]} />
        <meshToonMaterial color={STONE} gradientMap={toonRamp} side={DoubleSide} />
      </mesh>
      <Ring color={GOLD} at={[0, 0.56, 0]} rotate={[Math.PI / 2, 0, 0]} r={1.66} tube={0.07} />
      <Ring color={PALE_GOLD} at={[0, 0.57, 0]} rotate={[Math.PI / 2, 0, 0]} r={1.31} tube={0.05} />
      {/* The pool glows, so no light or shadow falls on it. */}
      <mesh>
        <latheGeometry args={[shaft, 24]} />
        <meshBasicMaterial color="#1277b8" side={DoubleSide} />
      </mesh>
      {[
        { r: 1.24, color: '#1c9ade' },
        { r: 1, color: '#35bdf2' },
        { r: 0.74, color: '#8ceaff' },
      ].map(({ r, color }, i) => (
        <mesh key={i} position-y={0.12 + i * 0.02} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[r, 24]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Claw key={i} turn={(i / 4) * Math.PI * 2 + Math.PI / 4} />
      ))}
      <group ref={crystal}>
        <group ref={gem}>
          <Post color="#2fb4ee" at={[0, 0.75, 0]} r={0.5} top={0.62} h={1.3} sides={7} />
          <Stone color="#5fd3fa" at={[0, 1.75, 0]} size={[0.86, 0.74, 0.86]} turn={0.4} />
        </group>
        {/* The brackets that hold it. */}
        {[0.5, 1.65, 2.75, 4.1, 5.2].map((angle, i) => (
          <group key={i} rotation-y={angle}>
            <Box color={STONE} at={[0.7, 0.95 + (i % 2) * 0.12, 0]} rotate={[0, 0, -0.12]} size={[0.2, 0.85, 0.34]} />
            <Box color="#a9b1b7" at={[0.84, 1.32 + (i % 2) * 0.12, 0]} size={[0.34, 0.24, 0.44]} />
            <Box color={GOLD} at={[1.02, 1.24 + (i % 2) * 0.12, 0]} rotate={[0, 0, 0.12]} size={[0.1, 0.46, 0.32]} />
          </group>
        ))}
      </group>
      <group ref={sparks}>
        {Array.from({ length: SPARKS }, (_, i) => (
          <mesh key={i}>
            <octahedronGeometry args={[0.065]} />
            <meshBasicMaterial color={i % 3 ? '#4aa8ff' : '#d8f7ff'} />
          </mesh>
        ))}
      </group>
      <group ref={squad}>
        {minions.map((_, i) => (
          <group key={i} visible={false}>
            <Minion />
          </group>
        ))}
      </group>
      <group position={[0, 0.36, 2.02]}>
        <Sign text="LEAGUE OF LEGENDS" width={3.6} height={0.56} />
      </group>
    </group>
  )
}

/** A pair of gold hooks that grip the rim, with a wedge of stone between them. */
function Claw({ turn }: { turn: number }) {
  return (
    <group rotation-y={turn}>
      <Box color={DARK_STONE} at={[1.78, 0.3, 0]} rotate={[0, 0, -0.75]} size={[0.8, 0.42, 0.42]} />
      <Box color="#b3bac0" at={[1.68, 0.56, 0]} rotate={[0, 0, -0.6]} size={[0.5, 0.2, 0.26]} />
      {[-1, 1].map((side) => (
        <group key={side} position={[1.66, 0.6, side * 0.32]} rotation={[0, side * -0.3, -0.55]}>
          <Box color={GOLD} size={[0.74, 0.22, 0.2]} />
          <Box color={PALE_GOLD} at={[-0.28, 0.17, 0]} size={[0.2, 0.2, 0.22]} />
          <Box color={PALE_GOLD} at={[0.3, 0.13, side * 0.05]} size={[0.2, 0.16, 0.26]} />
        </group>
      ))}
    </group>
  )
}

/** A little hooded creature with a club. Faces +z. */
function Minion() {
  return (
    <group>
      <Post color="#c23b3b" at={[0, 0.32, 0]} r={0.32} top={0.17} h={0.56} sides={10} />
      <Ball color="#3a2540" at={[0, 0.7, 0.05]} r={0.23} />
      <Post color="#e05a47" at={[0, 0.84, -0.05]} rotate={[-0.25, 0, 0]} r={0.31} top={0.02} h={0.52} sides={10} />
      <Ball color="#ffe27a" at={[-0.09, 0.69, 0.25]} r={0.05} />
      <Ball color="#ffe27a" at={[0.09, 0.69, 0.25]} r={0.05} />
      <Ball color="#3a2540" at={[-0.3, 0.42, 0.08]} r={0.09} />
      <group name="arm" position={[0.3, 0.45, 0.05]}>
        <Ball color="#3a2540" at={[0, 0, 0.08]} r={0.09} />
        <Post color="#8a5a3b" at={[0, 0.28, 0.1]} r={0.05} top={0.12} h={0.62} sides={7} />
      </group>
    </group>
  )
}
