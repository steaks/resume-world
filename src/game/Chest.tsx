import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide, FrontSide, MathUtils, type Group, type Mesh } from 'three'
import { islandById } from '../data/islands'
import type { Landmark } from '../data/landmarks'
import { useGame } from '../store'
import { BANK, pondDistance } from './flock'
import { groundHeight, playerPosition } from './world'
import { toon } from './toon'

const REACH = 1.9

export function Chest({ landmark }: { landmark: Landmark }) {
  const [x, z] = landmark.chest
  const opened = useGame((s) => s.collected.includes(landmark.id))
  // Points out the first chest until one has been opened.
  const first = useGame(
    (s) => s.phase !== 'title' && s.collected.length === 0 && islandById(s.startedOn).landing.chest === landmark.id,
  )
  const arrow = useRef<Group>(null)
  const lid = useRef<Group>(null)
  const marker = useRef<Mesh>(null)

  useFrame(({ clock }, dt) => {
    const { nearby, setNearby } = useGame.getState()
    // On the bank behind the pond's chest, the mother duck comes first.
    const near = Math.hypot(playerPosition.x - x, playerPosition.z - z) < REACH && !(landmark.id === 'codeducky' && pondDistance() < BANK)
    if (near) setNearby(landmark.id)
    else if (nearby === landmark.id) setNearby(null)

    if (lid.current) {
      lid.current.rotation.x = MathUtils.damp(lid.current.rotation.x, opened ? -1.9 : 0, 5, dt)
    }
    if (arrow.current) {
      arrow.current.position.y = 1.35 + Math.abs(Math.sin(clock.elapsedTime * 3.2)) * 0.7
      arrow.current.rotation.y += dt * 1.5
    }
    if (marker.current) {
      marker.current.position.y = 1.75 + Math.sin(clock.elapsedTime * 3) * 0.12
      marker.current.rotation.y += dt * 2
    }
  })

  return (
    <group position={[x, groundHeight(x, z), z]}>
      <mesh material={toon('#a3622d')} position-y={0.3} castShadow receiveShadow>
        <boxGeometry args={[1.1, 0.6, 0.75]} />
      </mesh>
      {[-0.42, 0.42].map((bx) => (
        <mesh key={bx} material={toon('#f5b829')} position={[bx, 0.3, 0]}>
          <boxGeometry args={[0.12, 0.62, 0.78]} />
        </mesh>
      ))}
      {opened && (
        // Clear of the gold bars, which end at 0.61. Level with them, the two would flicker.
        <mesh position-y={0.63} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.98, 0.62]} />
          <meshBasicMaterial color="#ffe99a" />
        </mesh>
      )}
      <group ref={lid} position={[0, 0.6, -0.37]}>
        <mesh material={toon('#b97238')} position={[0, 0.13, 0.37]} castShadow>
          <boxGeometry args={[1.14, 0.26, 0.79]} />
        </mesh>
        <mesh material={toon('#f5b829')} position={[0, 0.06, 0.78]}>
          <boxGeometry args={[0.2, 0.26, 0.06]} />
        </mesh>
      </group>
      {first && (
        <group ref={arrow}>
          {/* The dark one is a little bigger and inside out, which draws an outline. */}
          {[
            { color: '#ffc21f', grow: 0, side: FrontSide },
            { color: '#6b4226', grow: 0.09, side: BackSide },
          ].map(({ color, grow, side }) => (
            <group key={color}>
              <mesh position-y={0.4} rotation-x={Math.PI}>
                <coneGeometry args={[0.5 + grow * 1.6, 0.8 + grow * 3, 4]} />
                <meshBasicMaterial color={color} side={side} />
              </mesh>
              <mesh position-y={1.15}>
                <boxGeometry args={[0.32 + grow * 2, 0.75 + grow * 2, 0.32 + grow * 2]} />
                <meshBasicMaterial color={color} side={side} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {!opened && !first && (
        <mesh ref={marker}>
          <octahedronGeometry args={[0.2]} />
          <meshBasicMaterial color="#ffd23f" />
        </mesh>
      )}
    </group>
  )
}
