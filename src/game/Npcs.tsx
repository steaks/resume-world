import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, Vector3, type Group } from 'three'
import type { Island } from '../data/islands'
import { npcs, type Npc } from '../data/npcs'
import { useGame } from '../store'
import { dampAngle } from './angles'
import { Villager } from './characters'
import { floorHeight, nearestIsland, npcPositions, playerPosition, resolveObstacles } from './world'

const REACH = 1.9
const NOTICE = 3.2
const STROLL_SPEED = 0.9

/** Drawn by Ducklings.tsx and Rally.tsx. */
const elsewhere = ['mother', 'deuce', 'addie']

export function Npcs({ island }: { island: Island }) {
  const here = npcs.filter((n) => !elsewhere.includes(n.id) && nearestIsland(...n.home) === island)
  return here.map((npc) => <Character key={npc.id} npc={npc} />)
}

function Character({ npc }: { npc: Npc }) {
  const root = useRef<Group>(null)
  const model = useRef<Group>(null)
  const bubble = useRef<Group>(null)
  const met = useGame((s) => s.met.includes(npc.id))
  const hatless = useGame((s) => npc.id === 'cliff' && !s.foundHat)
  const look = hatless ? { ...npc.look, hat: undefined } : npc.look
  const position = npcPositions.get(npc.id)!
  const mind = useRef({ goal: new Vector3(npc.home[0], 0, npc.home[1]), rest: 0, stride: 0, heading: 0 })

  useFrame(({ clock }, frameDt) => {
    if (!root.current || !model.current) return
    const dt = Math.min(frameDt, 0.05)
    const m = mind.current
    const { nearbyNpc, setNearbyNpc, talk } = useGame.getState()

    const dx = playerPosition.x - position.x
    const dz = playerPosition.z - position.z
    const distance = Math.hypot(dx, dz)
    if (distance < REACH) {
      if (!nearbyNpc) setNearbyNpc(npc.id)
    } else if (nearbyNpc === npc.id) setNearbyNpc(null)

    // Stop and look at the player when they come close; otherwise stroll around home.
    let walking = false
    if (distance < NOTICE) m.heading = dampAngle(m.heading, Math.atan2(dx, dz), 8, dt)
    else if (npc.wander > 0) {
      const gx = m.goal.x - position.x
      const gz = m.goal.z - position.z
      const remaining = Math.hypot(gx, gz)
      m.rest -= dt
      if (remaining > 0.1 && m.rest < 0) {
        walking = true
        const step = Math.min(remaining, STROLL_SPEED * dt)
        position.x += (gx / remaining) * step
        position.z += (gz / remaining) * step
        resolveObstacles(position)
        m.heading = dampAngle(m.heading, Math.atan2(gx, gz), 6, dt)
        // Give up on goals that turn out to be behind something.
        if (m.rest < -5) m.goal.copy(position)
      } else if (remaining <= 0.1) {
        const angle = Math.random() * Math.PI * 2
        const radius = Math.sqrt(Math.random()) * npc.wander
        m.goal.set(npc.home[0] + Math.cos(angle) * radius, 0, npc.home[1] + Math.sin(angle) * radius)
        m.rest = 1 + Math.random() * 3
      }
    }

    position.y = floorHeight(position.x, position.z)
    root.current.position.copy(position)
    model.current.rotation.y = m.heading

    const t = clock.elapsedTime
    const speaking = talk?.npcId === npc.id
    if (walking) m.stride += dt * 9
    const swing = walking ? Math.sin(m.stride) * 0.5 : 0
    model.current.position.y = speaking
      ? Math.abs(Math.sin(t * 7)) * 0.06
      : walking
        ? Math.abs(Math.sin(m.stride)) * 0.05
        : 0
    const pose = (name: string, angle: number) => {
      const part = model.current!.getObjectByName(name)
      if (part) part.rotation.x = MathUtils.damp(part.rotation.x, angle, 12, dt)
    }
    pose('leg0', swing)
    pose('leg1', -swing)
    pose('arm0', -swing)
    pose('arm1', speaking ? -1.1 + Math.sin(t * 6) * 0.35 : swing)
    if (bubble.current) bubble.current.position.y = 2.25 + Math.sin(t * 2.5) * 0.06
  })

  return (
    <group ref={root}>
      <group ref={model}>
        {look.kind !== 'duck' && <Villager look={look} />}
      </group>
      {!met && (
        <group ref={bubble}>
          <Bubble />
        </group>
      )}
    </group>
  )
}

/** A speech bubble, over anyone the player has not spoken to. */
export function Bubble() {
  return (
    <>
      <mesh scale={[1.35, 0.9, 0.5]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.1, -0.24, 0]} rotation-z={Math.PI - 0.3}>
        <coneGeometry args={[0.07, 0.18, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {[-0.13, 0, 0.13].map((x) => (
        <mesh key={x} position={[x, 0.02, 0.12]}>
          <sphereGeometry args={[0.036, 8, 8]} />
          <meshBasicMaterial color="#3a2415" />
        </mesh>
      ))}
    </>
  )
}
