import { useMemo, useRef, type ComponentType } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { BugKind } from '../data/bugs'
import type { Bug } from './bugBrain'
import { Ball, Box, Post } from './shapes'
import { toonRamp } from './toon'

/** Every body faces +z and is about one unit wide. Bugs.tsx places it, turns it and scales it. */
interface BodyProps {
  bug: Bug
}

const DARK = '#3a2f45'

function Eyes({ y, z, gap = 0.12, r = 0.1 }: { y: number; z: number; gap?: number; r?: number }) {
  return [-1, 1].map((side) => (
    <group key={side}>
      <Ball color="#ffffff" r={r} at={[side * gap, y, z]} />
      <Ball color="#26190f" r={r * 0.52} at={[side * gap * 0.92, y, z + r * 0.75]} />
      <Box
        color="#26190f"
        at={[side * gap, y + r * 1.05, z + r * 0.4]}
        rotate={[0, 0, side * 0.45]}
        size={[r * 1.9, r * 0.4, r * 0.9]}
      />
    </group>
  ))
}

const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true })

/** A ghost trailing an arrow that points at nothing. */
function NullPointer({ bug }: BodyProps) {
  const ghost = useRef<THREE.Group>(null)
  const tail = useRef<THREE.Group>(null)
  // Its own materials, because each ghost fades by itself.
  const [skin, face, gold] = useMemo(
    () =>
      ['#b9a3f5', '#2a1d4a', '#ffd23f'].map(
        (color) => new THREE.MeshToonMaterial({ color, gradientMap: toonRamp, transparent: true }),
      ),
    [],
  )
  const hem = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), [])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const gone = bug.mode === 'fade' || bug.mode === 'hidden'
    // Solid only while the sword can hurt it.
    const solid = bug.mode === 'windup' || bug.mode === 'attack' || bug.mode === 'tired' || bug.mode === 'stunned'
    const opacity = THREE.MathUtils.damp(skin.opacity, gone ? 0 : solid ? 1 : 0.6, 9, dt)
    skin.opacity = face.opacity = gold.opacity = opacity
    ghost.current!.visible = opacity > 0.03
    ghost.current!.position.y = bug.mode === 'tired' ? 0.02 : 0.18 + Math.sin(t * 3) * 0.07
    // Rears up before it lunges.
    const rearing = bug.mode === 'windup'
    ghost.current!.scale.setScalar(THREE.MathUtils.damp(ghost.current!.scale.x, rearing ? 1.3 : 1, 9, dt))
    const lean = rearing ? -0.6 : bug.mode === 'attack' ? 0.5 : bug.mode === 'tired' ? 0.3 : 0
    ghost.current!.rotation.x = THREE.MathUtils.damp(ghost.current!.rotation.x, lean, 12, dt)
    tail.current!.rotation.y = Math.sin(t * 4) * 0.35
  })
  return (
    <group ref={ghost}>
      {/* Drawn twice: first only its depth, so that its far side never shows through. */}
      {[depthOnly, skin].map((material, pass) => (
        <group key={pass}>
          <mesh material={material} renderOrder={pass + 1} position-y={0.75} castShadow={pass === 1}>
            <sphereGeometry args={[0.42, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={material} renderOrder={pass + 1} position-y={0.45} castShadow={pass === 1}>
            <cylinderGeometry args={[0.42, 0.46, 0.6, 20, 1, true]} />
          </mesh>
          {hem.map((a) => (
            <mesh
              key={a}
              material={material}
              renderOrder={pass + 1}
              position={[Math.sin(a) * 0.3, 0.15, Math.cos(a) * 0.3]}
              rotation-x={Math.PI}
            >
              <coneGeometry args={[0.17, 0.24, 8]} />
            </mesh>
          ))}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} material={face} renderOrder={3} position={[side * 0.15, 0.78, 0.37]} scale={[1, 1.5, 0.4]}>
          <sphereGeometry args={[0.085, 12, 10]} />
        </mesh>
      ))}
      <mesh material={face} renderOrder={3} position={[0, 0.54, 0.42]} scale={[1, 1.2, 0.4]}>
        <sphereGeometry args={[0.08, 12, 10]} />
      </mesh>
      <group ref={tail} position={[0, 0.35, -0.38]}>
        <mesh material={gold} position-z={-0.25} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.055, 0.055, 0.55, 8]} />
        </mesh>
        <mesh material={gold} position-z={-0.62} rotation-x={-Math.PI / 2}>
          <coneGeometry args={[0.17, 0.3, 4]} />
        </mesh>
      </group>
    </group>
  )
}

/** Thin enough to see through. */
const wingSkin = new THREE.MeshBasicMaterial({
  color: '#ffffff',
  transparent: true,
  opacity: 0.6,
  side: THREE.DoubleSide,
  depthWrite: false,
})

/** A hornet in too much of a hurry to land. */
function RaceCondition({ bug }: BodyProps) {
  const body = useRef<THREE.Group>(null)
  const wings = useRef<THREE.Group>(null)
  const tail = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const { damp } = THREE.MathUtils
    const { mode } = bug
    const down = mode === 'tired'
    // Rears back to aim, then levels out. Worn out, it drops into the grass.
    const pitch = mode === 'windup' ? -0.85 : mode === 'attack' ? 0.3 : down ? 0.25 : 0
    const height = down ? 0.3 : (mode === 'windup' ? 0.85 : 0.55) + Math.sin(t * 6) * 0.05
    const b = body.current!
    b.rotation.x = damp(b.rotation.x, pitch, 14, dt)
    b.rotation.z = damp(b.rotation.z, mode === 'stalk' ? bug.side * 0.3 : 0, 10, dt)
    b.position.y = damp(b.position.y, height, 12, dt)
    // The sting swings forward underneath as it attacks.
    tail.current!.rotation.x = damp(
      tail.current!.rotation.x,
      mode === 'windup' || mode === 'attack' ? -0.75 : -0.3,
      14,
      dt,
    )
    const flap = down ? -0.25 + Math.sin(t * 8) * 0.05 : 0.35 + Math.sin(t * 55) * 0.5
    wings.current!.children.forEach((wing, i) => (wing.rotation.z = (i % 2 ? 1 : -1) * flap))
  })
  return (
    <group ref={body} position-y={0.55}>
      <Ball color={DARK} r={0.24} at={[0, 0, 0]} scale={[1, 0.95, 1.1]} />
      <Ball color="#ffc928" r={0.25} at={[0, 0.06, 0.36]} scale={[1.1, 1, 0.9]} />
      <Eyes y={0.12} z={0.53} gap={0.13} r={0.11} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Post color={DARK} at={[side * 0.13, 0.36, 0.44]} rotate={[0.5, 0, side * -0.45]} r={0.025} h={0.28} />
          <Ball color={DARK} r={0.05} at={[side * 0.19, 0.48, 0.51]} />
          {[-0.1, 0.04, 0.18].map((z) => (
            <Post key={z} color={DARK} at={[side * 0.2, -0.26, z]} rotate={[0.3, 0, side * 0.35]} r={0.025} h={0.26} />
          ))}
        </group>
      ))}
      <group ref={tail} position={[0, 0, -0.18]} rotation-x={-0.3}>
        <Ball color="#ffc928" r={0.27} at={[0, 0, -0.16]} />
        <Ball color={DARK} r={0.285} at={[0, 0, -0.29]} scale={[1, 1, 0.5]} />
        <Ball color="#ffc928" r={0.25} at={[0, 0, -0.41]} scale={[1, 1, 0.7]} />
        <Ball color={DARK} r={0.2} at={[0, 0, -0.54]} scale={[1, 1, 0.6]} />
        <Post color="#e0392b" at={[0, 0, -0.74]} rotate={[-Math.PI / 2, 0, 0]} r={0.07} top={0.005} h={0.26} />
      </group>
      <group ref={wings} position={[0, 0.2, -0.02]}>
        {[0, -0.16].flatMap((z) =>
          [-1, 1].map((side) => (
            <group key={`${z}${side}`} position-z={z}>
              <mesh
                material={wingSkin}
                position={[side * 0.4, 0, z]}
                rotation={[-Math.PI / 2, 0, side * (z ? -0.5 : -0.15)]}
                scale={[z ? 0.32 : 0.42, z ? 0.13 : 0.17, 1]}
              >
                <circleGeometry args={[1, 20]} />
              </mesh>
            </group>
          )),
        )}
      </group>
    </group>
  )
}

const SEGMENTS = 7
/** Length of the body along its back. */
const BACK = 1.05

/** A pill bug: a body made of segments. Armour outside, soft underneath. */
function SegmentationFault({ bug }: BodyProps) {
  const pose = useRef<THREE.Group>(null)
  const plates = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const sparks = useRef<THREE.Group>(null)
  const motion = useRef({ curl: 0, flip: 0, squash: 1, height: 0.34, blocked: 0, spark: 1 })

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const { damp } = THREE.MathUtils
    const { mode } = bug
    const m = motion.current
    const ball = mode === 'block' || mode === 'windup' || mode === 'attack'
    const onBack = mode === 'tired' || mode === 'stunned'
    m.curl = damp(m.curl, ball ? 1 : onBack ? -0.06 : 0.1, 16, dt)
    m.flip = damp(m.flip, onBack ? 1 : 0, 14, dt)
    // Presses down like a spring, then lets go.
    m.squash = damp(m.squash, mode === 'windup' ? 0.6 : mode === 'attack' ? 1.1 : 1, 14, dt)
    m.height = damp(m.height, mode === 'windup' ? 0.3 : ball ? 0.45 : 0.34, 14, dt)

    const p = pose.current!
    p.position.y = m.height
    p.scale.set(2 - m.squash, m.squash, 2 - m.squash).multiplyScalar(mode === 'windup' ? 0.95 : 1)
    p.rotation.x = mode === 'attack' ? (bug.time / 0.5) * Math.PI * 4 : 0
    p.rotation.z = m.flip * Math.PI + (onBack ? Math.sin(t * 9) * 0.16 : 0)

    // Lay the segments along an arc, which closes into a ring as the bug curls up.
    const bend = (m.curl * Math.PI * 2 * (SEGMENTS - 1)) / SEGMENTS
    const gap = BACK / SEGMENTS
    const spots = plates.current!.children
    let y = 0
    let z = 0
    let meanY = 0
    let meanZ = 0
    spots.forEach((plate, i) => {
      const angle = (0.5 - i / (SEGMENTS - 1)) * bend
      if (i > 0) {
        const between = angle + bend / (SEGMENTS - 1) / 2
        z -= Math.cos(between) * gap
        y += Math.sin(between) * gap
      }
      plate.position.set(0, y, z)
      plate.rotation.x = angle
      meanY += y / SEGMENTS
      meanZ += z / SEGMENTS
      const legs = plate.getObjectByName('legs')!
      legs.scale.setScalar(Math.max(0.01, 1 - m.curl))
      const pace = onBack ? 16 : bug.body.speed > 0 ? 10 + bug.body.speed * 4 : 0
      legs.rotation.x = pace ? Math.sin(t * pace + i * 1.7) * (onBack ? 0.7 : 0.4) : 0
    })
    plates.current!.position.set(0, -meanY, -meanZ)
    head.current!.scale.setScalar(Math.max(0.01, 1 - m.curl))

    if (bug.blocked !== m.blocked) {
      m.blocked = bug.blocked
      m.spark = 0
    }
    m.spark = Math.min(1, m.spark + dt * 3)
    sparks.current!.visible = m.spark < 1
    sparks.current!.children.forEach((spark, i) => {
      const a = (i / 8) * Math.PI * 2
      const reach = 0.45 + m.spark * 0.7
      spark.position.set(Math.cos(a) * reach, 0.5 + Math.sin(a) * reach * 0.8, 0.35)
      spark.rotation.z = a
      spark.scale.setScalar(1 - m.spark)
    })
  })

  return (
    <>
      <group ref={pose}>
        <group ref={plates}>
          {Array.from({ length: SEGMENTS }, (_, i) => {
            // Widest in the middle.
            const size = 1 - Math.abs(i - 3) * 0.055
            return (
              <group key={i}>
                <Ball color={i % 2 ? '#6d7f9c' : '#93a5c0'} r={0.36} scale={[1.15 * size, 0.8 * size, 0.42]} />
                <Ball color="#ffb59e" r={0.33} at={[0, -0.13, 0]} scale={[0.95 * size, 0.62 * size, 0.36]} />
                <group name="legs" position-y={-0.2}>
                  {[-1, 1].map((side) => (
                    <Box
                      key={side}
                      color="#3a2f45"
                      at={[side * 0.3, -0.1, 0]}
                      rotate={[0, 0, side * 0.5]}
                      size={[0.05, 0.26, 0.05]}
                    />
                  ))}
                </group>
                {i === 0 && (
                  <group ref={head} position={[0, 0, 0.14]}>
                    <Ball color="#6d7f9c" r={0.24} at={[0, -0.02, 0.02]} />
                    <Eyes y={0.08} z={0.2} gap={0.12} r={0.1} />
                    {[-1, 1].map((side) => (
                      <Post
                        key={side}
                        color="#3a2f45"
                        at={[side * 0.17, 0.26, 0.16]}
                        rotate={[0.6, 0, side * -0.5]}
                        r={0.022}
                        h={0.32}
                      />
                    ))}
                  </group>
                )}
              </group>
            )
          })}
        </group>
      </group>
      <group ref={sparks} visible={false}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i}>
            <boxGeometry args={[0.26, 0.07, 0.07]} />
            <meshBasicMaterial color={i % 2 ? '#fff3b0' : '#ffc928'} />
          </mesh>
        ))}
      </group>
    </>
  )
}

/** A blob that never gives anything back. */
function MemoryLeak({ bug }: BodyProps) {
  const blob = useRef<THREE.Group>(null)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const wobble = Math.sin(t * 5) * 0.06
    const tall = bug.mode === 'windup' ? 0.42 : bug.mode === 'attack' ? 1.4 : bug.mode === 'tired' ? 0.75 : 1 + wobble
    const s = blob.current!.scale
    s.y = THREE.MathUtils.damp(s.y, tall, 14, dt)
    s.x = s.z = 1 / Math.sqrt(s.y)
  })
  return (
    <group ref={blob}>
      <Ball color="#2c9c8f" r={0.46} at={[0, 0.4, 0]} scale={[1, 0.95, 1]} />
      <Ball color="#2c9c8f" r={0.52} at={[0, 0.12, 0]} scale={[1.05, 0.28, 1.05]} />
      <Post color="#2c9c8f" at={[0, 0.88, 0]} r={0.16} top={0.01} h={0.26} />
      <Ball color="#8fe3d5" r={0.1} at={[-0.2, 0.68, 0.24]} scale={[1.2, 0.8, 0.6]} />
      {[
        [0.36, 0.42, 0.16],
        [-0.38, 0.3, -0.08],
        [0.12, 0.5, -0.4],
      ].map(([x, y, z]) => (
        <Ball key={x} color="#7ad6c6" r={0.09} at={[x, y, z]} />
      ))}
      <Eyes y={0.48} z={0.4} gap={0.15} r={0.12} />
      <Ball color="#17544d" r={0.12} at={[0, 0.25, 0.42]} scale={[1.3, 0.5, 0.4]} />
    </group>
  )
}

export const bugBodies: Record<BugKind['id'], ComponentType<BodyProps>> = {
  null: NullPointer,
  race: RaceCondition,
  segfault: SegmentationFault,
  leak: MemoryLeak,
}
