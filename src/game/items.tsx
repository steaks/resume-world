import type { ComponentType } from 'react'
import { useGame } from '../store'
import { Duck } from './characters'
import { Ball, Box, Post, Ring } from './shapes'

/** The magnifying glass: Krunkite's item, and the emblem on its roof. */
export function Lens() {
  return (
    <group rotation-z={-0.6}>
      <Ring color="#f5b829" r={0.36} tube={0.07} />
      <mesh>
        <circleGeometry args={[0.34, 24]} />
        <meshBasicMaterial color="#bff3ff" transparent opacity={0.7} side={2} />
      </mesh>
      <Post color="#a8432f" at={[0, -0.68, 0]} r={0.09} top={0.07} h={0.55} />
    </group>
  )
}

function Scanner() {
  return (
    <group rotation-y={-0.7}>
      <Box color="#3b4552" at={[0, 0.1, 0.1]} size={[0.32, 0.28, 0.7]} />
      <Box color="#e05a47" at={[0, 0.1, 0.47]} size={[0.26, 0.16, 0.05]} />
      <Box color="#55606e" at={[0, -0.22, -0.1]} rotate={[0.25, 0, 0]} size={[0.2, 0.5, 0.22]} />
    </group>
  )
}

function Boots() {
  return [-0.22, 0.22].map((x) => (
    <group key={x} position-x={x} rotation-y={0.6}>
      <Post color="#c2542d" at={[0, 0.08, -0.05]} r={0.14} top={0.17} h={0.45} />
      <Box color="#c2542d" at={[0, -0.18, 0.06]} size={[0.26, 0.2, 0.46]} />
      <Box color="#3a2415" at={[0, -0.31, 0.06]} size={[0.28, 0.07, 0.5]} />
      <Ring color="#f5b829" at={[0, 0.28, -0.05]} rotate={[Math.PI / 2, 0, 0]} r={0.16} tube={0.04} />
    </group>
  ))
}

function Potion() {
  return (
    <group>
      <Ball color="#35b6e6" r={0.34} at={[0, -0.1, 0]} />
      <Post color="#dff6ff" r={0.12} h={0.3} at={[0, 0.32, 0]} />
      <Post color="#8a5a3b" r={0.13} top={0.1} h={0.16} at={[0, 0.52, 0]} />
      <Ring color="#ff9d3b" r={0.34} tube={0.05} at={[0, -0.1, 0]} rotate={[Math.PI / 2, 0, 0]} />
    </group>
  )
}

function Hook() {
  return (
    <group>
      <Post color="#8d99a6" r={0.06} h={0.6} at={[0, 0.1, 0]} />
      <Ring color="#8a5a3b" r={0.13} tube={0.045} at={[0, 0.5, 0]} />
      {[0, 1, 2].map((i) => (
        <group key={i} rotation-y={(i * Math.PI * 2) / 3}>
          <Post color="#8d99a6" r={0.05} h={0.36} at={[0.14, -0.2, 0]} rotate={[0, 0, 0.9]} />
          <Post color="#8d99a6" r={0.06} top={0.01} h={0.3} at={[0.29, 0.02, 0]} rotate={[0, 0, -0.1]} />
        </group>
      ))}
    </group>
  )
}

function Diploma() {
  return (
    <group rotation-z={0.35}>
      <Post color="#fff4d6" r={0.14} h={0.95} rotate={[0, 0, Math.PI / 2]} />
      <Post color="#e0702c" r={0.155} h={0.12} rotate={[0, 0, Math.PI / 2]} />
      <Ball color="#24386b" r={0.1} at={[0, 0, 0.15]} />
    </group>
  )
}

function Racket() {
  return (
    <group rotation-z={-0.5}>
      <group scale={[0.85, 1.1, 1]}>
        <Ring color="#e05a47" r={0.36} tube={0.045} at={[0, 0.2, 0]} />
        {[-0.2, -0.1, 0, 0.1, 0.2].map((x) => (
          <group key={x}>
            <Box color="#ffffff" at={[x, 0.2, 0]} size={[0.015, 0.6, 0.015]} />
            <Box color="#ffffff" at={[0, 0.2 + x, 0]} size={[0.6, 0.015, 0.015]} />
          </group>
        ))}
      </group>
      <Post color="#3a2415" r={0.05} h={0.55} at={[0, -0.44, 0]} />
      <Ball color="#d9f23c" r={0.11} at={[0.45, 0.4, 0.1]} />
    </group>
  )
}

function Quill() {
  return (
    <group rotation-z={-0.4}>
      <Ball color="#6d8df0" r={0.2} at={[0, 0.25, 0]} scale={[0.8, 2.4, 0.2]} />
      <Post color="#fff4d6" r={0.02} top={0.025} h={1.1} at={[0, 0, 0.04]} />
      <Post color="#3a2415" r={0.005} top={0.035} h={0.16} at={[0, -0.62, 0.04]} />
    </group>
  )
}

function Camera() {
  return (
    <group rotation-y={-0.3}>
      <Box color="#3b4552" size={[0.8, 0.5, 0.3]} />
      <Box color="#55606e" at={[0, 0.3, 0]} size={[0.3, 0.14, 0.24]} />
      <Post color="#8d99a6" at={[0, 0, 0.22]} rotate={[Math.PI / 2, 0, 0]} r={0.2} h={0.18} sides={20} />
      <Post color="#35b6e6" at={[0, 0, 0.32]} rotate={[Math.PI / 2, 0, 0]} r={0.14} h={0.02} sides={20} />
      <Box color="#ffd23f" at={[0.28, 0.16, 0.16]} size={[0.14, 0.1, 0.03]} />
    </group>
  )
}

function Branch() {
  return (
    <group rotation-z={0.3}>
      <Post color="#8a5a3b" r={0.07} top={0.05} h={1.1} />
      <Post color="#8a5a3b" at={[0.17, 0.12, 0]} rotate={[0, 0, -0.8]} r={0.05} top={0.03} h={0.5} />
      <Ball color="#46b868" at={[0.36, 0.32, 0]} r={0.15} scale={[1, 1, 0.5]} />
      <Ball color="#46b868" at={[0, 0.58, 0]} r={0.17} scale={[1, 1, 0.5]} />
      <Ball color="#2f9e5b" at={[-0.14, 0.3, 0]} r={0.11} scale={[1, 1, 0.5]} />
    </group>
  )
}

const RubberDuck = () => (
  <group scale={0.5} rotation-y={0.5} position-y={-0.3}>
    <Duck />
  </group>
)

function Chalk() {
  return (
    <group>
      <Post color="#e05a47" at={[0, -0.12, 0]} r={0.28} top={0.34} h={0.6} />
      <Ring color="#26303c" at={[0, 0.18, 0]} rotate={[Math.PI / 2, 0, 0]} r={0.34} tube={0.05} />
      <Ball color="#ffffff" at={[0, 0.2, 0]} r={0.3} scale={[1, 0.6, 1]} />
      <Ball color="#ffffff" at={[0.24, 0.5, 0]} r={0.1} />
      <Ball color="#ffffff" at={[-0.2, 0.6, 0]} r={0.07} />
    </group>
  )
}

function Hand() {
  return [-2, -1, 0, 1, 2].map((i) => (
    <group key={i} position={[i * 0.05, -0.45, i * 0.025]} rotation-z={i * -0.26}>
      <Box color="#fffdf5" at={[0, 0.6, 0]} size={[0.42, 0.64, 0.015]} />
      <Box
        color={i % 2 ? '#26190f' : '#e0392b'}
        at={[-0.1, 0.76, 0.012]}
        rotate={[0, 0, Math.PI / 4]}
        size={[0.1, 0.1, 0.01]}
      />
    </group>
  ))
}

function Emerald() {
  return (
    <group rotation-y={0.3}>
      <Post color="#2fd98a" at={[0, 0.25, 0]} r={0.46} top={0.26} h={0.24} sides={6} />
      <Post color="#17a563" at={[0, -0.22, 0]} r={0} top={0.46} h={0.7} sides={6} />
    </group>
  )
}

export const items: Record<string, ComponentType> = {
  krunkite: Lens,
  datasembly: Scanner,
  hurdlr: Boots,
  apt: Potion,
  leoquery: Hook,
  exceptions: Camera,
  contributor: Branch,
  codeducky: RubberDuck,
  uva: Diploma,
  freelance: Racket,
  stackoverflow: Quill,
  climbing: Chalk,
  cards: Hand,
  league: Emerald,
}

/** Whatever just came out of a chest. */
export function HeldItem() {
  const active = useGame((s) => s.active)
  const Item = active ? items[active] : undefined
  return Item ? <Item /> : null
}
