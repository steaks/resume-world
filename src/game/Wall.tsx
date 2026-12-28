import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BoxGeometry, DodecahedronGeometry, DoubleSide, IcosahedronGeometry, OctahedronGeometry, type Group, type Mesh, type Sprite, type SpriteMaterial } from 'three'
import { play } from '../audio'
import { useGame } from '../store'
import { cliffFace } from './cliffFace'
import { climber, corner, GROUND, hole, holds, isLesson, nextStop, MOST_ROCKS, prize, rockKinds, stepClimb, stepRocks, TOP, wall } from './climb'
import { moveAxis } from './input'
import { labelTexture } from './labels'
import { burst } from './party'
import { Box, Post, Stone } from './shapes'
import { toon, toonRamp } from './toon'
import { playerPosition } from './world'

/** Height of a hanging climber's hands above their feet. */
const HANDS = 1.45
const face = cliffFace(TOP, hole)
/** Every hold is pale, to stand out from the cliff. */
const PALE = '#f0e6d8'
const NEXT = '#ffd23f'
const ROCK = '#54474a'
const HOLD: [number, number, number] = [0.44, 0.27, 0.32]
const GRASS = '#7fcf5c'
/** The key to press for each way. */
const arrows = { left: '←', up: '↑', right: '→', down: '↓' }

/** A very tall climbing wall. Only here while the player is. */
export function Wall() {
  useFrame((_, frameDt) => {
    const { phase, away, travel, grabHat } = useGame.getState()
    if (phase !== 'playing' || away !== 'wall') return
    const axis = moveAxis()
    const before = climber.combo
    const event = stepClimb(playerPosition, axis.x, -axis.z, Math.min(frameDt, 0.05))
    // Each grab in a row sounds a little higher, and every tenth is a party.
    const { combo } = climber
    if (event === 'leap') {
      play('pock', Math.min(1, combo / 30))
      if (Math.floor(combo / 10) > Math.floor(before / 10)) burst(playerPosition.x, playerPosition.y + 1.5, playerPosition.z)
    } else if (event === 'back') play('dodge')
    else if (event === 'slip') play('snap')
    else if (event === 'landed') play('thud', 0.7)
    else if (event === 'found') {
      play('cheer')
      burst(playerPosition.x, playerPosition.y + 1.5, playerPosition.z)
      grabHat(climber.clock)
    } else if (event === 'done') travel(null)
    for (const news of stepRocks(Math.min(frameDt, 0.05))) {
      if (news === 'loose') play('snap', 0.3)
      else if (news === 'hit') play('thud')
      else if (news === 'grazed') play('pock', 0)
      else play('thud', 0.25)
    }
  })
  return (
    <group position={[wall.x, 0, wall.z]}>
      <Post color="#f3dc9c" at={[0, -0.6, 0]} r={11} top={10} h={2.4} sides={28} />
      <mesh geometry={face} castShadow receiveShadow>
        <meshToonMaterial vertexColors gradientMap={toonRamp} />
      </mesh>
      {/* The cliff is hollow. This stops the sky from showing through behind the hole. */}
      <Box color="#84746c" at={[0, TOP - 1.3, hole.back - 0.75]} size={[13, 2.1, 1.2]} />
      {/* Turf on the top, thick enough to stand out over the last hold. */}
      <Box color={GRASS} at={[0, TOP - 0.17, (hole.back - 3.55) / 2]} size={[14.4, 0.34, hole.back + 3.55]} />
      {[
        [-7.2, hole.x - hole.halfW],
        [hole.x + hole.halfW, 7.2],
      ].map(([left, right]) => (
        <Box key={left} color={GRASS} at={[(left + right) / 2, TOP - 0.17, (hole.back + 1.15) / 2]} size={[right - left, 0.34, 1.15 - hole.back]} />
      ))}
      {turf.map(([x, y, z, size], i) => (
        <Stone key={i} color={i % 3 ? GRASS : '#6cbb4c'} at={[x, y, z]} size={[size, size * 0.55, size * 0.7]} turn={i} />
      ))}
      {/* Fallen from the cliff. */}
      {fallen.map(([x, z, size], i) => (
        <Stone key={i} color={i % 2 ? '#8d7c73' : '#7d6d66'} at={[x, 0.55 + size * 0.4, z]} size={[size, size * 0.8, size]} turn={i * 2} />
      ))}
      <Box color="#3f78c9" at={[0, 0.85, 0.95]} size={[11, 0.3, 1.9]} />
      {holds.map(({ x, y }, i) => (
        <Stone key={i} color={PALE} at={[x, y + HANDS, 0.14]} size={HOLD} turn={i} />
      ))}
      <Next />
      <Stone color={ROCK} at={[corner.x, corner.y + HANDS + 1.25, 0.25]} size={[1.15, 0.36, 0.75]} />
      <Stone color={ROCK} at={[corner.x + 0.75, corner.y + HANDS + 0.35, 0.1]} size={[0.26, 1.2, 0.42]} />
      <FallingRocks />
      <Summit />
      <Hint />
    </group>
  )
}

/** Tufts along the top edge: x, y, z and size. */
const turf = Array.from({ length: 16 }, (_, i) => [-6.9 + i * 0.92, TOP - 0.25, 1.1 + 0.15 * Math.sin(i * 4), 0.55 + 0.2 * Math.sin(i * 2.6)]).filter(
  ([x]) => Math.abs(x - hole.x) > hole.halfW + 0.3,
)
/** Boulders at the foot of the cliff: x, z and size. */
const fallen = [
  [-7.1, 1.4, 0.9],
  [-8.2, 0.5, 0.6],
  [-6.4, 2.3, 0.4],
  [7.2, 1.3, 0.8],
  [8.3, 0.7, 1],
  [6.6, 2.4, 0.45],
]

/** A flag, and Cliff's hat until it has been returned. The hat floats over whoever has picked it up. */
function Summit() {
  const returned = useRef(useGame.getState().foundHat)
  const hat = useRef<Group>(null)
  const halo = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const { found, x, y, z } = climber
    hat.current!.visible = !returned.current
    hat.current!.position.set(found ? x : prize.x, (found ? y + 2.1 : TOP + 0.9) + Math.sin(t * 3) * 0.1, found ? z : prize.z)
    hat.current!.rotation.y = t * 1.5
    halo.current!.visible = !found
    halo.current!.scale.setScalar(1 + Math.sin(t * 4) * 0.12)
  })
  return (
    <>
      <Post color="#f7f9fb" at={[prize.x + 1.7, TOP + 1.5, prize.z]} r={0.07} h={3} />
      <mesh material={toon('#e0392b')} position={[prize.x + 2.35, TOP + 2.55, prize.z]} castShadow>
        <boxGeometry args={[1.2, 0.75, 0.05]} />
      </mesh>
      <mesh ref={halo} position={[prize.x, TOP + 0.03, prize.z]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.4, 0.52, 32]} />
        <meshBasicMaterial color="#ffd23f" side={DoubleSide} />
      </mesh>
      <group ref={hat} scale={1.3}>
        <Post color="#e05a47" r={0.44} h={0.05} sides={20} />
        <Post color="#e05a47" at={[0, 0.13, 0]} r={0.27} top={0.22} h={0.24} sides={16} />
      </group>
    </>
  )
}

/** The hold to grab next: big, bright and ringed, with an arrow. Only during the lesson. */
function Next() {
  const root = useRef<Group>(null)
  const stone = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  const arrow = useRef<Sprite>(null)
  useFrame(({ clock }) => {
    const next = climber.found || climber.mode === 'falling' || !isLesson() ? null : nextStop()
    root.current!.visible = next !== null
    if (!next) return
    const beat = Math.sin(clock.elapsedTime * 8)
    root.current!.position.set(next.x, next.y + HANDS, 0.14)
    // Turned like the hold that it covers, so that the hold itself seems to light up.
    const turn = holds.findIndex(({ x, y }) => x === next.x && y === next.y)
    stone.current!.rotation.set(turn * 1.3, turn * 2.1, 0)
    ring.current!.scale.setScalar(1 + beat * 0.08)
    const a = arrow.current!
    ;(a.material as SpriteMaterial).map = labelTexture(arrows[next.way])
    // Beside the hold on the side being pointed to, and nudging that way.
    const nudge = 1.4 + beat * 0.1
    const { way } = next
    a.position.set(way === 'left' ? -nudge : way === 'right' ? nudge : 0, way === 'up' ? nudge : way === 'down' ? -nudge : 0, 0.8)
  })
  return (
    <group ref={root}>
      <group scale={HOLD}>
        <mesh ref={stone} material={toon(NEXT)} scale={1.2} castShadow>
          <dodecahedronGeometry args={[1]} />
        </mesh>
      </group>
      <mesh ref={ring} position-z={0.4} renderOrder={5}>
        <ringGeometry args={[0.62, 0.76, 28]} />
        <meshBasicMaterial color="#ffffff" depthTest={false} transparent />
      </mesh>
      <sprite ref={arrow} scale={[17, 2.66, 1]} renderOrder={10}>
        <spriteMaterial map={labelTexture(arrows.up)} transparent depthTest={false} />
      </sprite>
    </group>
  )
}

/** Each kind has its own colour, and comes in a few shapes. */
const rockColors = { pebble: '#4c5a68', stone: ROCK, boulder: '#7a4534' }
const rockShapes = [new DodecahedronGeometry(1), new IcosahedronGeometry(1), new OctahedronGeometry(1.1), new BoxGeometry(1.5, 1.1, 1.3)]

function FallingRocks() {
  const root = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    root.current!.children.forEach((child, i) => {
      const rock = climber.rocks[i]
      child.visible = rock !== undefined
      if (!rock) return
      const { kind, look, x, y, spent } = rock
      const { size, speed } = rockKinds[kind]
      const mesh = child as Mesh
      mesh.geometry = rockShapes[Math.floor(look * rockShapes.length)]
      mesh.material = toon(rockColors[kind])
      // Some are longer than others. Knocked outwards when it has hit somebody.
      mesh.scale.set(size, size * (0.8 + ((look * 7) % 1) * 0.35), size * 0.9)
      mesh.position.set(x, y, spent ? 1.6 : 0.75)
      const turn = (t + look * 9) * speed * 0.7
      mesh.rotation.set(turn, look * 6, turn * (look < 0.5 ? 0.6 : -0.6))
    })
  })
  return (
    <group ref={root}>
      {Array.from({ length: MOST_ROCKS }, (_, i) => (
        <mesh key={i} visible={false} castShadow />
      ))}
    </group>
  )
}

/** Shows the way until the first leap. */
function Hint() {
  const sprite = useRef<Sprite>(null)
  useFrame(({ clock }) => {
    sprite.current!.visible = climber.at === 0
    sprite.current!.position.y = GROUND + 5.9 + Math.sin(clock.elapsedTime * 5) * 0.15
  })
  return (
    <sprite ref={sprite} position={[-2, 0, 1]} scale={[6.4, 1, 1]} renderOrder={10}>
      <spriteMaterial map={labelTexture('Follow the arrows!')} transparent depthTest={false} />
    </sprite>
  )
}
