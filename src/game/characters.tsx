import type { ReactNode } from 'react'
import type { Npc } from '../data/npcs'
import { toon } from './toon'
import { Ball, Box, Post, Ring } from './shapes'

/** A rubber duck, facing +z. */
export function Duck() {
  return (
    <group>
      <Ball color="#ffd23f" r={0.8} at={[0, 0.5, 0]} scale={[0.9, 0.75, 1.2]} />
      <Ball color="#ffd23f" r={0.52} at={[0, 1.35, 0.5]} />
      <Ball color="#f08a24" r={0.22} at={[0, 1.25, 1]} scale={[1.3, 0.5, 1.2]} />
      <Post color="#ffd23f" at={[0, 0.85, -0.95]} rotate={[-0.7, 0, 0]} r={0.28} top={0.02} h={0.6} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Ball color="#26190f" r={0.08} at={[side * 0.27, 1.5, 0.92]} />
          <Ball color="#f5b829" r={0.45} at={[side * 0.68, 0.6, -0.1]} scale={[0.3, 0.6, 1]} />
        </group>
      ))}
    </group>
  )
}

/** Leo's face: on the workshop gable, and on Leo. */
export function LionHead() {
  return (
    <group>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2
        return <Ball key={i} color="#d9722a" r={0.24} at={[Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0]} />
      })}
      <Ball color="#ffc94d" r={0.5} scale={[1, 1, 0.6]} />
      {[-0.17, 0.17].map((x) => (
        <Ball key={x} color="#26190f" r={0.06} at={[x, 0.1, 0.29]} />
      ))}
      <Ball color="#fff4d6" r={0.18} at={[0, -0.16, 0.24]} scale={[1.2, 0.8, 0.8]} />
      <Ball color="#6b2f1a" r={0.07} at={[0, -0.07, 0.39]} />
    </group>
  )
}

/** Body parts named `leg0`, `leg1`, `arm0`, `arm1` are swung by Npcs.tsx and Rally.tsx. `holding` goes in the right hand. */
export function Villager({ look, holding }: { look: Exclude<Npc['look'], { kind: 'duck' }>; holding?: ReactNode }) {
  return (
    <group>
      {[-0.13, 0.13].map((x, i) => (
        <group key={x} name={`leg${i}`} position={[x, 0.42, 0]}>
          <Post color="#4a5462" at={[0, -0.12, 0]} r={0.09} h={0.3} sides={8} />
          <Box color="#3a2415" at={[0, -0.32, 0.04]} size={[0.18, 0.18, 0.28]} />
        </group>
      ))}
      <Post color={look.shirt} at={[0, 0.68, 0]} r={0.33} top={0.2} h={0.62} />
      {[-0.28, 0.28].map((x, i) => (
        <group key={x} name={`arm${i}`} position={[x, 0.9, 0]}>
          <Post color={look.shirt} at={[0, -0.14, 0]} r={0.08} h={0.32} sides={8} />
          <Ball color={look.skin} at={[0, -0.34, 0]} r={0.085} />
          {i === 0 && holding}
        </group>
      ))}
      {look.kind === 'lion' ? (
        <group position-y={1.38} scale={0.72}>
          <LionHead />
        </group>
      ) : (
        <group position-y={1.32}>
          <Ball color={look.skin} r={0.32} />
          <mesh material={toon(look.hair)} rotation-x={-0.35} position={[0, 0.07, -0.05]} castShadow>
            <sphereGeometry args={[0.345, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          </mesh>
          {[-0.11, 0.11].map((x) => (
            <Ball key={x} color="#26190f" r={0.045} at={[x, -0.02, 0.29]} scale={[1, 1.5, 0.6]} />
          ))}
          {look.hat && (
            <group position={[0, 0.27, -0.03]} rotation-x={-0.1}>
              <Post color={look.hat} r={0.44} h={0.05} sides={20} />
              <Post color={look.hat} at={[0, 0.13, 0]} r={0.27} top={0.22} h={0.24} sides={16} />
              <Ring color="#3a2415" at={[0, 0.05, 0]} rotate={[Math.PI / 2, 0, 0]} r={0.265} tube={0.025} />
            </group>
          )}
        </group>
      )}
    </group>
  )
}
