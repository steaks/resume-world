import { useRef, type ComponentType } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { Landmark } from '../data/landmarks'
import { Krunkite } from './Krunkite'
import { Duck, LionHead } from './characters'
import { Rally } from './Rally'
import { Ball, Box, Dome, Post, Ring } from './shapes'
import { Sign } from './Sign'
import { toon } from './toon'
import { groundHeight } from './world'

// Every building is centred on its landmark's position. Matching colliders live in world.ts.

const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/** A supermarket with a giant barcode on the roof. */
function Datasembly() {
  return (
    <group>
      <Box color="#f4efe6" at={[0, 1.6, 0]} size={[8, 3.2, 4.4]} />
      <Box color="#2c9c8f" at={[0, 3.3, 0]} size={[8.3, 0.3, 4.7]} />
      {range(10).map((i) => (
        <Box
          key={i}
          color={i % 2 ? '#ffffff' : '#e05a47'}
          at={[-3.42 + i * 0.76, 2.15, 2.6]}
          rotate={[0.45, 0, 0]}
          size={[0.76, 0.1, 1]}
        />
      ))}
      <Box color="#3b4552" at={[0, 0.95, 2.2]} size={[2.1, 1.9, 0.1]} />
      {[-0.5, 0.5].map((x) => (
        <Box key={x} color="#a9e4f2" at={[x, 0.95, 2.26]} size={[0.9, 1.7, 0.06]} />
      ))}
      {[-2.6, 2.6].map((x) => (
        <Box key={x} color="#ffe08a" at={[x, 1.1, 2.22]} size={[1.9, 1.1, 0.08]} />
      ))}
      <group position={[0, 2.95, 2.42]}>
        <Sign text="DATASEMBLY" width={4} height={0.7} />
      </group>
      <Box color="#ffffff" at={[0, 4.4, 0]} size={[4.4, 1.9, 0.25]} />
      {[0.14, 0.3, 0.1, 0.22, 0.1, 0.34, 0.14, 0.1, 0.26, 0.12, 0.3].map((w, i) => (
        <Box key={i} color="#26190f" at={[-1.75 + i * 0.35, 4.45, 0.14]} size={[w * 0.75, 1.4, 0.04]} />
      ))}
      {[
        { x: -5, color: '#f0593e' },
        { x: -4.3, color: '#ffb52e' },
      ].map(({ x, color }) => (
        <group key={x} position={[x, 0, 1.3]}>
          <Box color="#a3622d" at={[0, 0.25, 0]} size={[0.62, 0.5, 1]} />
          {range(6).map((i) => (
            <Ball key={i} color={color} r={0.15} at={[-0.15 + (i % 2) * 0.3, 0.55, -0.3 + Math.floor(i / 2) * 0.3]} />
          ))}
        </group>
      ))}
    </group>
  )
}

/** A car racking up miles on a treadmill road, in front of a billboard. */
function Hurdlr() {
  const dashes = useRef<Group>(null)
  const car = useRef<Group>(null)
  const wheels = useRef<Group>(null)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    dashes.current?.children.forEach((dash, i) => {
      dash.position.x = 3.1 - ((t * 2.4 + i * 1.24) % 6.2)
    })
    wheels.current?.children.forEach((wheel) => (wheel.rotation.z -= dt * 8))
    if (car.current) car.current.position.y = 0.32 + Math.abs(Math.sin(t * 9)) * 0.03
  })
  return (
    <group>
      <Box color="#4a5462" at={[0, 0.15, 0]} size={[7.2, 0.3, 2.8]} />
      {[-3.6, 3.6].map((x) => (
        <Post key={x} color="#f5b829" at={[x, 0.15, 0]} rotate={[Math.PI / 2, 0, 0]} r={0.2} h={2.8} />
      ))}
      <group ref={dashes}>
        {range(5).map((i) => (
          <group key={i} position={[0, 0.31, 0.95]}>
            <Box color="#ffffff" size={[0.6, 0.02, 0.12]} />
          </group>
        ))}
      </group>
      <group ref={car} position-y={0.32}>
        <Box color="#e05a47" at={[0, 0.55, 0]} size={[2.5, 0.5, 1.2]} />
        <Box color="#e05a47" at={[-0.1, 0.98, 0]} size={[1.35, 0.5, 1.05]} />
        <Box color="#a9e4f2" at={[-0.1, 0.98, 0]} size={[1.12, 0.34, 1.1]} />
        <Box color="#a9e4f2" at={[-0.1, 0.98, 0]} size={[1.4, 0.34, 0.86]} />
        <Box color="#ffe08a" at={[1.24, 0.6, 0]} size={[0.06, 0.16, 0.9]} />
        <group ref={wheels}>
          {[
            [-0.8, 0.6],
            [0.8, 0.6],
            [-0.8, -0.6],
            [0.8, -0.6],
          ].map(([x, z]) => (
            <group key={`${x},${z}`} position={[x, 0.3, z]}>
              <Post color="#26190f" rotate={[Math.PI / 2, 0, 0]} r={0.3} h={0.22} />
              <Box color="#d9dee4" size={[0.32, 0.09, 0.25]} />
            </group>
          ))}
        </group>
      </group>
      {[-2.4, 2.4].map((x) => (
        <Post key={x} color="#6b4226" at={[x, 1.7, -2.3]} r={0.13} h={3.4} />
      ))}
      <Box color="#2b9c5e" at={[0, 3.35, -2.3]} size={[6, 1.9, 0.2]} />
      <group position={[0, 3.75, -2.18]}>
        <Sign text="HURDLR" width={3.6} height={0.8} />
      </group>
      <group position={[0, 2.88, -2.18]}>
        <Sign text="20,000,000+ miles logged" width={5.2} height={0.6} />
      </group>
    </group>
  )
}

/** A domed lab between two giant test tubes, A and B. */
function Apt() {
  const tubes = useRef<Group>(null)
  useFrame(({ clock }) => {
    tubes.current?.children.forEach((bubble, i) => {
      const t = (clock.elapsedTime * 0.35 + i * 0.29) % 1
      bubble.position.y = 1 + t * 1.9
      bubble.scale.setScalar(0.5 + t * 0.6)
    })
  })
  return (
    <group>
      <Post color="#8d99a6" at={[0, 0.15, 0]} r={2.75} h={0.4} sides={24} />
      <Post color="#f7f9fb" at={[0, 1.2, 0]} r={2.45} h={2.1} sides={24} />
      <Ring color="#7a5bd0" at={[0, 2.25, 0]} rotate={[Math.PI / 2, 0, 0]} r={2.45} tube={0.12} />
      <Dome color="#b9a5f0" at={[0, 2.25, 0]} r={2.4} />
      <Post color="#8d99a6" at={[0, 4.9, 0]} r={0.05} h={0.9} />
      <Ball color="#f0593e" at={[0, 5.4, 0]} r={0.16} />
      <Box color="#7a5bd0" at={[0, 1, 2.42]} size={[1.1, 1.6, 0.14]} />
      <group position={[0, 2.32, 2.62]}>
        <Sign text="APT TEST LAB" width={3} height={0.6} />
      </group>
      {[
        { x: -3.4, label: 'A', color: '#35b6e6' },
        { x: 3.4, label: 'B', color: '#ff9d3b' },
      ].map(({ x, label, color }) => (
        <group key={label} position={[x, 0, 0.8]}>
          <Post color="#55606e" at={[0, 0.35, 0]} r={0.85} h={0.7} />
          <Post color={color} at={[0, 1.7, 0]} r={0.58} h={2.2} />
          <mesh position-y={2.1}>
            <cylinderGeometry args={[0.68, 0.68, 3, 16]} />
            <meshBasicMaterial color="#e6fbff" transparent opacity={0.3} depthWrite={false} />
          </mesh>
          <Ring color="#f7f9fb" at={[0, 3.6, 0]} rotate={[Math.PI / 2, 0, 0]} r={0.68} tube={0.07} />
          <group position={[0, 0.36, 0.86]}>
            <Sign text={label} width={0.6} height={0.5} />
          </group>
        </group>
      ))}
      <group ref={tubes}>
        {range(8).map((i) => (
          <group key={i} position={[(i % 2 ? 3.4 : -3.4) + Math.sin(i * 2.4) * 0.3, 1, 1.36]}>
            <Ball color="#ffffff" r={0.1} />
          </group>
        ))}
      </group>
    </group>
  )
}

/** A timber workshop with a lion (Leo) on the gable, a turning gear and an anvil. */
function LeoQuery() {
  const gear = useRef<Group>(null)
  useFrame((_, dt) => {
    if (gear.current) gear.current.rotation.z += dt * 0.7
  })
  return (
    <group>
      <Box color="#b97a45" at={[0, 1.35, 0]} size={[5, 2.7, 3.8]} />
      {range(4).map((i) => (
        <Box key={i} color="#8a5a3b" at={[0, 0.35 + i * 0.68, 0]} size={[5.08, 0.1, 3.88]} />
      ))}
      {[-1, 1].map((side) => (
        <Box
          key={side}
          color="#c2542d"
          at={[side * 1.5, 3.45, 0]}
          rotate={[0, 0, side * -0.62]}
          size={[3.75, 0.24, 4.5]}
        />
      ))}
      {/* Gable: a three-sided prism lying on its side. */}
      <group position={[0, 3.1, 0]} scale={[1.55, 0.95, 1]}>
        <Post color="#d99a5e" rotate={[Math.PI / 2, Math.PI, 0]} r={1.55} h={3.7} sides={3} />
      </group>
      <group position={[0, 3.35, 2.2]}>
        <LionHead />
      </group>
      <Box color="#5b3620" at={[-1, 0.95, 1.92]} size={[1.3, 1.8, 0.12]} />
      <Box color="#ffe08a" at={[1.2, 1.35, 1.92]} size={[1.2, 0.9, 0.1]} />
      <group position={[0, 2.25, 2.02]}>
        <Sign text="LEO QUERY" width={3} height={0.6} />
      </group>
      <group position={[3.5, 0, 1.2]}>
        <Post color="#8a5a3b" at={[0, 0.25, 0]} r={0.42} h={0.5} />
        <Box color="#55606e" at={[0, 0.62, 0]} size={[0.4, 0.3, 0.35]} />
        <Box color="#6d7988" at={[0, 0.85, 0]} size={[1.1, 0.22, 0.45]} />
      </group>
      <group ref={gear} position={[2.75, 2, 1.1]}>
        <Post color="#8d99a6" rotate={[Math.PI / 2, 0, 0]} r={0.6} h={0.2} sides={16} />
        {range(8).map((i) => (
          <group key={i} rotation-z={(i * Math.PI) / 4}>
            <Box color="#8d99a6" at={[0.68, 0, 0]} size={[0.26, 0.24, 0.2]} />
          </group>
        ))}
        <Post color="#3b4552" rotate={[Math.PI / 2, 0, 0]} r={0.2} h={0.24} />
      </group>
    </group>
  )
}

/** The Rotunda: brick drum, white dome, columned portico. */
function Uva() {
  return (
    <group>
      <Post color="#b5533c" at={[0, 1.6, -0.8]} r={2.5} h={3.2} sides={28} />
      <Post color="#ffffff" at={[0, 3.25, -0.8]} r={2.62} h={0.25} sides={28} />
      <Post color="#f1ede4" at={[0, 3.5, -0.8]} r={2.3} h={0.3} sides={28} />
      <group position={[0, 3.6, -0.8]} scale={[1, 0.7, 1]}>
        <Dome color="#ffffff" r={2.15} />
      </group>
      {[0, 1, 2].map((i) => (
        <Box key={i} color="#e8e2d4" at={[0, 0.1 + i * 0.18, 1.55 - i * 0.2]} size={[4.4, 0.2, 2.9 - i * 0.4]} />
      ))}
      <Box color="#5b3620" at={[0, 1.4, 1.66]} size={[0.9, 1.6, 0.12]} />
      {range(6).map((i) => (
        <Post key={i} color="#ffffff" at={[-1.85 + i * 0.74, 1.55, 2.3]} r={0.15} top={0.13} h={2.1} />
      ))}
      <Box color="#ffffff" at={[0, 2.8, 1.6]} size={[4.3, 0.45, 1.9]} />
      <group position={[0, 3.4, 1.6]} scale={[1.55, 0.55, 1]}>
        <Post color="#ffffff" rotate={[Math.PI / 2, Math.PI, 0]} r={1.6} h={1.9} sides={3} />
      </group>
      <group position={[0, 2.8, 2.57]}>
        <Sign text="UNIVERSITY OF VIRGINIA" width={4} height={0.4} />
      </group>
    </group>
  )
}

/** A tennis court with an endless rally, and a giant phone running the app. */
function Freelance() {
  return (
    <group>
      <Box color="#3c8f6b" at={[0, 0.02, 0.4]} size={[10, 0.08, 5]} />
      <Box color="#3f78c9" at={[0, 0.04, 0.4]} size={[8, 0.08, 3.8]} />
      {[-1.5, 2.3].map((z) => (
        <Box key={z} color="#ffffff" at={[0, 0.05, z]} size={[8.08, 0.08, 0.08]} />
      ))}
      {[-4, -2, 2, 4].map((x) => (
        <Box key={x} color="#ffffff" at={[x, 0.05, 0.4]} size={[0.08, 0.08, 3.8]} />
      ))}
      <Box color="#ffffff" at={[0, 0.05, 0.4]} size={[4, 0.08, 0.08]} />
      <Box color="#f7f9fb" at={[0, 0.45, 0.4]} size={[0.06, 0.7, 4.2]} />
      {[-1.75, 2.55].map((z) => (
        <Post key={z} color="#3b4552" at={[0, 0.5, z]} r={0.08} h={1} />
      ))}
      <group position-z={0.4}>
        <Rally />
      </group>
      <Box color="#26303c" at={[0, 2.2, -2.7]} size={[2.4, 4.2, 0.3]} />
      <Box color="#8be0a4" at={[0, 2.2, -2.53]} size={[2.1, 3.6, 0.04]} />
      <group position={[0, 3.2, -2.48]}>
        <Sign text="SMASH" width={1.8} height={0.6} />
      </group>
      <Ball color="#d9f23c" at={[0, 1.9, -2.5]} r={0.55} scale={[1, 1, 0.3]} />
    </group>
  )
}

/** A pond where a very large rubber duck does laps. */
function CodeDucky() {
  const duck = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!duck.current) return
    const a = clock.elapsedTime * 0.35
    duck.current.position.set(Math.cos(a) * 1.3, 0.12 + Math.sin(a * 6) * 0.04, Math.sin(a) * 1.3)
    duck.current.rotation.y = -a
  })
  return (
    <group>
      <Post color="#3fb4d8" at={[0, 0.02, 0]} r={3} h={0.12} sides={28} />
      {range(18).map((i) => {
        const a = (i / 18) * Math.PI * 2
        return (
          <Ball
            key={i}
            color={i % 3 ? '#9aa5b1' : '#b4bdc7'}
            r={0.42 + (i % 4) * 0.05}
            at={[Math.cos(a) * 3, 0.05, Math.sin(a) * 3]}
            scale={[1, 0.65, 1]}
          />
        )
      })}
      <group ref={duck}>
        <Duck />
      </group>
      <group position={[0, 0, -3.1]}>
        {[-1.5, 1.5].map((x) => (
          <Post key={x} color="#6b4226" at={[x, 1.4, 0]} r={0.1} h={2.8} />
        ))}
        <group position={[0, 2.5, 0.12]}>
          <Sign text="CODE DUCKY POND" width={3.8} height={0.7} />
        </group>
      </group>
    </group>
  )
}

/** A leaning tower of giant books, topped with a question mark. */
function StackOverflow() {
  const mark = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (mark.current) mark.current.rotation.y = Math.sin(clock.elapsedTime) * 0.6
  })
  const books = ['#f08a24', '#3f78c9', '#8d99a6', '#e05a47', '#f08a24', '#2c9c8f']
  return (
    <group>
      {books.map((color, i) => (
        <group key={i} position={[Math.sin(i * 1.9) * 0.28, 0.32 + i * 0.6, 0]} rotation-y={Math.sin(i * 2.3) * 0.16}>
          <Box color={color} size={[3.9 - i * 0.14, 0.56, 3]} />
          <Box color="#fffdf5" at={[0.08, 0, 0.06]} size={[3.8 - i * 0.14, 0.4, 3]} />
        </group>
      ))}
      <group position={[0, 1, 2]}>
        <Sign text="STACK OVERFLOW" width={3.4} height={0.6} />
      </group>
      <group ref={mark} position={[0, 4.4, 0]}>
        <mesh material={toon('#ffd23f')} position-y={0.55} rotation-z={-0.9} castShadow>
          <torusGeometry args={[0.42, 0.14, 8, 20, Math.PI * 1.35]} />
        </mesh>
        <Post color="#ffd23f" at={[0.02, 0, 0]} r={0.14} h={0.4} />
        <Ball color="#ffd23f" at={[0.02, -0.42, 0]} r={0.17} />
      </group>
      {[0, 1, 2].map((i) => (
        <Box
          key={i}
          color={books[i + 2]}
          at={[2.6, 0.16 + i * 0.3, 1]}
          rotate={[0, i * 0.4, 0]}
          size={[1.3, 0.28, 1]}
        />
      ))}
    </group>
  )
}

/** A giant camera that catches errors in the act. */
function Exceptions() {
  const flash = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (flash.current) flash.current.visible = clock.elapsedTime % 4 < 0.12
  })
  return (
    <group>
      <Box color="#3b4552" at={[0, 1.7, 0]} size={[4.8, 3.2, 2.2]} />
      {/* Slightly taller than the body, so the two tops do not flicker through each other. */}
      <Box color="#d9dee4" at={[0, 3.1, 0]} size={[4.86, 0.52, 2.26]} />
      <Box color="#55606e" at={[0, 3.65, 0]} size={[1.7, 0.7, 1.5]} />
      <Post color="#e05a47" at={[-1.7, 3.45, 0]} r={0.35} h={0.3} />
      <Post color="#8d99a6" at={[0, 1.55, 1.2]} rotate={[Math.PI / 2, 0, 0]} r={1.15} h={0.5} sides={28} />
      <Post color="#26303c" at={[0, 1.55, 1.45]} rotate={[Math.PI / 2, 0, 0]} r={0.95} h={0.1} sides={28} />
      <Post color="#35b6e6" at={[0, 1.55, 1.5]} rotate={[Math.PI / 2, 0, 0]} r={0.7} h={0.06} sides={28} />
      <Ball color="#dff6ff" at={[-0.25, 1.8, 1.5]} r={0.16} />
      <Box color="#fff4d6" at={[1.75, 2.35, 1.12]} size={[0.8, 0.5, 0.08]} />
      <group ref={flash} position={[1.75, 2.35, 1.3]}>
        <mesh>
          <sphereGeometry args={[0.7, 16, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
      </group>
      <group position={[0, 3.06, 1.16]}>
        <Sign text="EXCEPTIONS.JS" width={3.4} height={0.46} />
      </group>
      {/* Warning triangle on top. */}
      <group position={[0, 4.75, 0]}>
        <Post color="#ffd23f" rotate={[Math.PI / 2, Math.PI, 0]} r={0.8} h={0.2} sides={3} />
        <Box color="#26190f" at={[0, 0.12, 0.12]} size={[0.13, 0.5, 0.04]} />
        <Box color="#26190f" at={[0, -0.25, 0.12]} size={[0.13, 0.13, 0.04]} />
      </group>
    </group>
  )
}

/** A monument shaped like a git graph: three branches merging into the trunk. */
function Contributor() {
  const branches = [
    { x: -2, y: 3.5, color: '#7a5bd0', name: 'VOID' },
    { x: 0, y: 4.3, color: '#e05a47', name: 'CORDOVA' },
    { x: 2, y: 3.5, color: '#3f78c9', name: 'YII' },
  ]
  return (
    <group>
      <Box color="#8d99a6" at={[0, 0.25, 0]} size={[5.2, 0.5, 1.4]} />
      <Post color="#f0a03a" at={[0, 1.2, 0]} r={0.17} h={1.6} />
      <Ball color="#f0a03a" at={[0, 1.6, 0]} r={0.4} />
      {branches.map(({ x, y, color, name }) => {
        const dy = y - 1.6
        return (
          <group key={name}>
            <Post
              color={color}
              at={[x / 2, 1.6 + dy / 2, 0]}
              rotate={[0, 0, -Math.atan2(x, dy)]}
              r={0.14}
              h={Math.hypot(x, dy)}
            />
            <Ball color={color} at={[x, y, 0]} r={0.42} />
            <group position={[x, y - 0.68, 0.45]}>
              <Sign text={name} width={1.5} height={0.42} />
            </group>
          </group>
        )
      })}
      <group position={[0, 0.27, 0.72]}>
        <Sign text="OPEN SOURCE CONTRIBUTIONS" width={4.8} height={0.42} />
      </group>
    </group>
  )
}

/** An indoor climbing wall, dotted with holds. */
function Climbing() {
  const holds = ['#f0593e', '#ffd23f', '#35b6e6', '#7fcf5c', '#ff7f9f']
  return (
    <group>
      <Box color="#a58d78" at={[0, 2.1, -1]} size={[4.6, 4.2, 1.2]} />
      <Box color="#937b67" at={[-1.2, 2.4, -0.4]} rotate={[0.12, 0.1, 0]} size={[1.9, 3.6, 0.5]} />
      <Box color="#b59d88" at={[1.3, 1.5, -0.4]} rotate={[-0.1, -0.1, 0]} size={[1.8, 2.8, 0.5]} />
      {range(16).map((i) => (
        <Ball
          key={i}
          color={holds[i % holds.length]}
          r={0.14}
          at={[-1.8 + ((i * 1.37) % 3.7), 0.5 + ((i * 0.225) % 3.4), i % 2 ? -0.08 : -0.02]}
        />
      ))}
      <group position={[0, 4.5, -0.6]}>
        <Sign text="AGGRESSIVELY MEDIOCRE" width={4} height={0.5} />
      </group>
    </group>
  )
}

/** Five giant cards standing in a fan behind a card table. */
function Cards() {
  const suits = ['#e0392b', '#26190f', '#e0392b', '#26190f', '#e0392b']
  return (
    <group>
      {suits.map((color, i) => {
        const offset = i - 2
        return (
          <group key={i} position={[offset * 1.05, 0, -0.5 - i * 0.06]} rotation-z={offset * -0.13}>
            <Box color="#fffdf5" at={[0, 2.1 - Math.abs(offset) * 0.16, 0]} size={[1.7, 2.7, 0.05]} />
            <Box
              color={color}
              at={[-0.5, 3 - Math.abs(offset) * 0.16, 0.03]}
              rotate={[0, 0, Math.PI / 4]}
              size={[0.26, 0.26, 0.03]}
            />
          </group>
        )
      })}
      <Post color="#8a5a3b" at={[0, 0.35, 0.6]} r={0.25} h={0.7} />
      <Post color="#2b7a52" at={[0, 0.75, 0.6]} r={1.15} h={0.14} sides={24} />
      <Ring color="#8a5a3b" at={[0, 0.78, 0.6]} rotate={[Math.PI / 2, 0, 0]} r={1.15} tube={0.09} />
      {range(5).map((i) => (
        <Box
          key={i}
          color={i % 2 ? '#ffffff' : '#ffd9d2'}
          at={[-0.5 + i * 0.25, 0.84 + i * 0.012, 0.7 + Math.abs(i - 2) * 0.08]}
          rotate={[0, (2 - i) * 0.25, 0]}
          size={[0.32, 0.02, 0.46]}
        />
      ))}
      <group position={[0, 1.75, -0.2]}>
        <Sign text="NINA'S FIVE" width={3} height={0.6} />
      </group>
    </group>
  )
}

/** A giant emerald turning above a stone tower base. */
function League() {
  const gem = useRef<Group>(null)
  useFrame(({ clock }, dt) => {
    if (!gem.current) return
    gem.current.rotation.y += dt * 0.7
    gem.current.position.y = 3.2 + Math.sin(clock.elapsedTime * 1.4) * 0.12
  })
  return (
    <group>
      <Post color="#7c8794" at={[0, 0.3, 0]} r={2.1} h={0.6} sides={8} />
      <Post color="#96a1ad" at={[0, 0.9, 0]} r={1.6} top={1.2} h={0.7} sides={8} />
      {range(4).map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        return (
          <Post
            key={i}
            color="#66717e"
            at={[Math.cos(a) * 1.5, 1.2, Math.sin(a) * 1.5]}
            r={0.26}
            top={0.04}
            h={1.7}
            sides={5}
          />
        )
      })}
      <group ref={gem}>
        <Post color="#1fbf75" at={[0, 0.55, 0]} r={1.05} top={0.6} h={0.5} sides={6} />
        <Post color="#17a563" at={[0, -0.5, 0]} r={0} top={1.05} h={1.6} sides={6} />
      </group>
      <group position={[0, 0.42, 2.2]}>
        <Sign text="LEAGUE OF LEGENDS" width={3.6} height={0.56} />
      </group>
    </group>
  )
}

const buildings: Record<string, ComponentType> = {
  krunkite: Krunkite,
  datasembly: Datasembly,
  hurdlr: Hurdlr,
  apt: Apt,
  leoquery: LeoQuery,
  stackoverflow: StackOverflow,
  exceptions: Exceptions,
  contributor: Contributor,
  uva: Uva,
  freelance: Freelance,
  codeducky: CodeDucky,
  climbing: Climbing,
  cards: Cards,
  league: League,
}

export function Building({ landmark }: { landmark: Landmark }) {
  const [x, z] = landmark.position
  const Model = buildings[landmark.id]
  return (
    <group position={[x, groundHeight(x, z), z]}>
      <Model />
    </group>
  )
}
