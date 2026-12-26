import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import { toon } from './toon'
import { Lens } from './items'
import { Sign } from './Sign'

/** A little newsroom with a printing press running beside it. Colliders live in world.ts. */
export function Krunkite() {
  const emblem = useRef<Group>(null)
  useFrame((_, dt) => {
    if (emblem.current) emblem.current.rotation.y += dt * 0.8
  })

  return (
    <group>
      <mesh material={toon('#8d99a6')} position-y={0.15} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.5, 4.2]} />
      </mesh>
      <mesh material={toon('#fdf0d5')} position-y={1.6} castShadow receiveShadow>
        <boxGeometry args={[4.9, 2.7, 3.7]} />
      </mesh>
      {/* Roof: a four-sided cone turned square, stretched to the building's footprint. */}
      <group position-y={3.75} scale={[1, 1, 0.78]}>
        <mesh material={toon('#3d6fd6')} rotation-y={Math.PI / 4} castShadow>
          <coneGeometry args={[4.1, 1.8, 4]} />
        </mesh>
      </group>
      <group ref={emblem} position-y={5.7} scale={1.3}>
        <Lens />
      </group>

      <mesh material={toon('#a8432f')} position={[0, 1.05, 1.87]}>
        <boxGeometry args={[1.05, 1.6, 0.1]} />
      </mesh>
      <mesh material={toon('#f5b829')} position={[0.35, 1.05, 1.95]}>
        <sphereGeometry args={[0.07, 8, 8]} />
      </mesh>
      {[-1.6, 1.6].map((wx) => (
        <group key={wx} position={[wx, 1.35, 1.87]}>
          <mesh material={toon('#6b4226')}>
            <boxGeometry args={[1.05, 1.05, 0.08]} />
          </mesh>
          <mesh position-z={0.05}>
            <planeGeometry args={[0.82, 0.82]} />
            <meshBasicMaterial color="#ffe08a" />
          </mesh>
          <mesh material={toon('#6b4226')} position-z={0.07}>
            <boxGeometry args={[0.07, 0.85, 0.04]} />
          </mesh>
        </group>
      ))}
      <group position={[0, 2.6, 2.4]}>
        <Sign text="KRUNKITE" width={3} height={0.68} />
      </group>

      <PrintingPress />
      <NewspaperStack />
    </group>
  )
}

function PrintingPress() {
  const upper = useRef<Mesh>(null)
  const lower = useRef<Mesh>(null)
  const sheets = useRef<Group>(null)
  useFrame(({ clock }, dt) => {
    if (upper.current) upper.current.rotation.x -= dt * 3
    if (lower.current) lower.current.rotation.x += dt * 3
    sheets.current?.children.forEach((sheet, i) => {
      // Each sheet slides out of the rollers towards the camera, then loops.
      const t = (clock.elapsedTime * 0.45 + i / 3) % 1
      sheet.position.set(0, 0.86 - t * t * 0.45, t * 1.1)
      sheet.rotation.x = -Math.PI / 2 + t * 0.6
      sheet.scale.setScalar(Math.min(1, t * 6, (1 - t) * 6) || 0.001)
    })
  })
  return (
    <group position={[4.3, 0, 0.6]}>
      <mesh material={toon('#55606e')} position-y={0.3} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.6, 1.6]} />
      </mesh>
      {[-1.02, 1.02].map((px) => (
        <mesh key={px} material={toon('#3b4552')} position={[px, 1.05, -0.2]} castShadow>
          <boxGeometry args={[0.24, 1.6, 0.9]} />
        </mesh>
      ))}
      {[
        { ref: upper, y: 1.36 },
        { ref: lower, y: 0.8 },
      ].map(({ ref, y }) => (
        <mesh key={y} ref={ref} material={toon('#e05a47')} position={[0, y, -0.2]} castShadow>
          <boxGeometry args={[1.8, 0.38, 0.38]} />
        </mesh>
      ))}
      <group ref={sheets}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <planeGeometry args={[1.3, 0.75]} />
            <meshBasicMaterial color="#fffdf5" side={2} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function NewspaperStack() {
  return (
    <group position={[-3.4, 0, 1.8]}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position-y={0.12 + i * 0.22} rotation-y={i * 0.35}>
          <mesh material={toon('#fffdf5')} castShadow receiveShadow>
            <boxGeometry args={[0.95, 0.2, 0.7]} />
          </mesh>
          <mesh material={toon('#a8432f')}>
            <boxGeometry args={[0.1, 0.21, 0.71]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
