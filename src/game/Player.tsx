import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import { play } from '../audio'
import { useGame } from '../store'
import { dampAngle } from './angles'
import { climber, onWall } from './climb'
import { combat, HURT_SECONDS } from './combat'
import { isRunning, moveAxis, takeSwing } from './input'
import { inPuddle } from './puddles'
import {
  floorHeight,
  groundHeight,
  npcPositions,
  PATH_HALF_WIDTH,
  pathDistance,
  playerPosition as position,
  resolveCollisions,
} from './world'
import { Racket } from './Rally'
import { onHighway, trip } from './road'
import { match } from './tennis'
import { toon } from './toon'
import { HeldItem } from './items'
import { Box, Post } from './shapes'

const WALK_SPEED = 5
const RUN_SPEED = 8
const PUDDLE_DRAG = 0.7
/** Seconds of wading that cost a heart. Long enough to dash through one puddle unharmed. */
const SOAK_SECONDS = 0.5
const SWING_SECONDS = 0.24
const SWING_COOLDOWN = 0.1

const { damp } = MathUtils

/** What the ground here sounds like underfoot. */
function footing() {
  const { x, y, z } = position
  if (onHighway(z)) return 'path'
  if (y > groundHeight(x, z) + 0.02) return 'wood'
  return pathDistance(x, z) < PATH_HALF_WIDTH ? 'path' : 'grass'
}

export function Player() {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const scarf = useRef<Group>(null)
  const item = useRef<Group>(null)
  const sword = useRef<Group>(null)
  const racket = useRef<Group>(null)
  const slash = useRef<Mesh>(null)
  const motion = useRef({
    swing: Infinity,
    fall: 0,
    vx: 0,
    vz: 0,
    heading: Math.PI,
    stride: 0,
    lift: 0,
    soaked: 0,
  })

  useFrame(({ clock }, frameDt) => {
    if (!root.current || !body.current) return
    const dt = Math.min(frameDt, 0.05)
    const m = motion.current
    const { phase, talk, hurt, hasRun, hasAttacked } = useGame.getState()

    // Nobody can steer while a car is sending them through the air.
    const flying = onHighway(position.z) && trip.bonk !== null
    // On the wall, climb.ts does the moving.
    const climbing = onWall(position.z)
    const axis = phase === 'playing' && !flying && !climbing ? moveAxis() : { x: 0, z: 0 }
    if (!hasRun && isRunning() && (axis.x || axis.z)) useGame.setState({ hasRun: true })
    const stuck = inPuddle(position.x, position.z)
    const top = (isRunning() ? RUN_SPEED : WALK_SPEED) * (stuck ? PUDDLE_DRAG : 1)
    m.vx = damp(m.vx, axis.x * top, 12, dt)
    m.vz = damp(m.vz, axis.z * top, 12, dt)
    position.x += (m.vx + combat.knockX) * dt
    position.z += (m.vz + combat.knockZ) * dt
    combat.knockX = damp(combat.knockX, 0, 7, dt)
    combat.knockZ = damp(combat.knockZ, 0, 7, dt)
    combat.hurt = Math.max(0, combat.hurt - dt)
    resolveCollisions(position)

    if (phase !== 'playing') m.soaked = 0
    else if (combat.hurt === 0) m.soaked = Math.max(0, m.soaked + (stuck ? dt : -dt))
    if (m.soaked > SOAK_SECONDS) {
      m.soaked = 0
      combat.hurt = HURT_SECONDS
      hurt(1, 'Memory Leak')
    }

    position.y = floorHeight(position.x, position.z)

    const showing = phase === 'opening' || phase === 'banner'
    if (climbing) m.heading = climber.found ? 0 : Math.PI
    if (showing) m.heading = dampAngle(m.heading, 0, 8, dt)
    else if (talk) {
      const npc = npcPositions.get(talk.npcId)!
      m.heading = dampAngle(m.heading, Math.atan2(npc.x - position.x, npc.z - position.z), 10, dt)
    } else if (axis.x || axis.z) m.heading = dampAngle(m.heading, Math.atan2(axis.x, axis.z), 14, dt)
    else if (match.side) m.heading = dampAngle(m.heading, -match.side * (Math.PI / 2), 10, dt)

    m.swing += dt
    if (takeSwing() && !climbing && m.swing > SWING_SECONDS + SWING_COOLDOWN) {
      m.swing = 0
      combat.swing++
      play('swing')
      if (!hasAttacked) useGame.setState({ hasAttacked: true })
    }
    const swinging = m.swing < SWING_SECONDS && phase === 'playing'
    combat.swinging = swinging
    combat.heading = m.heading
    combat.vx = m.vx
    combat.vz = m.vz

    // Blink while recovering from a bump.
    root.current.visible = combat.hurt === 0 || phase === 'fainted' || Math.floor(combat.hurt * 12) % 2 === 0
    root.current.position.set(position.x, position.y, position.z)
    root.current.rotation.y = m.heading
    m.fall = phase === 'fainted' ? damp(m.fall, 1, 6, dt) : 0
    root.current.rotation.x = (-Math.PI / 2) * m.fall
    root.current.position.y += 0.25 * m.fall
    if (flying) {
      root.current.position.y += trip.lift
      root.current.rotation.x = -trip.bonk! * 14
    }

    // Animation: everything is driven by ground speed.
    const speed = Math.hypot(m.vx, m.vz)
    const effort = Math.min(speed / WALK_SPEED, 1.4)
    const steps = Math.floor(m.stride / Math.PI)
    m.stride += speed * dt * 2.1
    if (speed > 1 && Math.floor(m.stride / Math.PI) > steps) play(stuck ? 'squelch' : footing())
    const swing = Math.sin(m.stride) * 0.75 * effort
    const idle = Math.sin(clock.elapsedTime * 2.2) * 0.02
    body.current.position.y = Math.abs(Math.sin(m.stride)) * 0.08 * effort + idle
    body.current.rotation.x = 0.1 * effort
    leftLeg.current!.rotation.x = swing
    rightLeg.current!.rotation.x = -swing
    leftArm.current!.rotation.x = -swing
    m.lift = damp(m.lift, showing ? 1 : 0, 7, dt)
    rightArm.current!.rotation.x = MathUtils.lerp(swing, -Math.PI, m.lift)
    if (climbing && climber.mode !== 'standing') {
      // One hand up and then the other, or both waving on the way down.
      const falling = climber.mode === 'slipping' || climber.mode === 'falling'
      const wave = Math.sin(clock.elapsedTime * 22) * 0.5
      leftArm.current!.rotation.x = -Math.PI + (falling ? wave : climber.hand ? 0.1 : 0.55)
      rightArm.current!.rotation.x = -Math.PI + (falling ? -wave : climber.hand ? 0.55 : 0.1)
      leftLeg.current!.rotation.x = falling ? wave : climber.hand ? -0.7 : -0.1
      rightLeg.current!.rotation.x = falling ? -wave : climber.hand ? -0.1 : -0.7
      if (falling) root.current.rotation.z = Math.sin(clock.elapsedTime * 9) * 0.35
      else root.current.rotation.z = 0
    } else root.current.rotation.z = 0
    // A swing holds the arm straight out and sweeps the whole body round.
    const sweep = m.swing / SWING_SECONDS
    body.current.rotation.y = swinging ? MathUtils.lerp(-1.3, 1.3, sweep) : 0
    if (swinging) rightArm.current!.rotation.x = -Math.PI / 2
    sword.current!.rotation.x = swinging ? 0 : -1.8
    sword.current!.visible = m.lift < 0.1 && !match.side && !climbing
    racket.current!.visible = match.side !== 0
    racket.current!.rotation.x = sword.current!.rotation.x
    slash.current!.visible = swinging
    ;(slash.current!.material as MeshBasicMaterial).opacity = 0.75 * (1 - sweep)

    scarf.current!.rotation.x = 0.25 + effort * 0.75 + Math.sin(clock.elapsedTime * 9) * 0.12 * effort

    item.current!.scale.setScalar(Math.max(0.001, m.lift))
    item.current!.rotation.y = Math.sin(clock.elapsedTime * 2) * 0.4
  })

  return (
    <group ref={root}>
      {[
        { ref: leftLeg, x: 0.13 },
        { ref: rightLeg, x: -0.13 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0.42, 0]}>
          <mesh material={toon('#f2e3c6')} position-y={-0.12} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.3, 8]} />
          </mesh>
          <mesh material={toon('#7a4a2b')} position={[0, -0.32, 0.04]} castShadow>
            <boxGeometry args={[0.18, 0.18, 0.28]} />
          </mesh>
        </group>
      ))}
      <group ref={body}>
        <mesh material={toon('#2f63c9')} position-y={0.68} castShadow>
          <cylinderGeometry args={[0.2, 0.33, 0.62, 10]} />
        </mesh>
        <mesh material={toon('#7a4a2b')} position-y={0.6}>
          <cylinderGeometry args={[0.285, 0.3, 0.09, 10]} />
        </mesh>
        <mesh material={toon('#f0593e')} position-y={0.98} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.18, 0.08, 6, 14]} />
        </mesh>
        <group ref={scarf} position={[0.05, 0.98, -0.2]}>
          <mesh material={toon('#f0593e')} position-y={-0.26} castShadow>
            <boxGeometry args={[0.18, 0.52, 0.05]} />
          </mesh>
        </group>
        {[
          { ref: leftArm, x: 0.28 },
          { ref: rightArm, x: -0.28 },
        ].map(({ ref, x }) => (
          <group key={x} ref={ref} position={[x, 0.9, 0]}>
            <mesh material={toon('#2f63c9')} position-y={-0.14} castShadow>
              <capsuleGeometry args={[0.075, 0.2, 4, 8]} />
            </mesh>
            <mesh material={toon('#f6c79b')} position-y={-0.34}>
              <sphereGeometry args={[0.085, 10, 8]} />
            </mesh>
            {ref === rightArm && (
              <group ref={racket} position-y={-0.36} visible={false}>
                <group position-y={0.36} scale={1.3}>
                  <Racket />
                </group>
              </group>
            )}
            {ref === rightArm && (
              <group ref={sword} position-y={-0.36}>
                <Post color="#6b4226" r={0.035} h={0.2} />
                <Box color="#f5b829" at={[0, -0.12, 0]} size={[0.3, 0.06, 0.08]} />
                <Box color="#e8f1f8" at={[0, -0.5, 0]} size={[0.11, 0.72, 0.04]} />
              </group>
            )}
          </group>
        ))}
        <group position-y={1.32}>
          <mesh material={toon('#f6c79b')} castShadow>
            <sphereGeometry args={[0.32, 18, 14]} />
          </mesh>
          <mesh material={toon('#5b3620')} position={[0, 0.07, -0.05]} rotation-x={-0.35} castShadow>
            <sphereGeometry args={[0.345, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          </mesh>
          {[-0.11, 0.11].map((x) => (
            <mesh key={x} position={[x, -0.02, 0.3]} scale={[1, 1.6, 0.5]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color="#26190f" />
            </mesh>
          ))}
        </group>
      </group>
      {/* The arc the blade leaves behind, centred on the way the player faces. */}
      <mesh ref={slash} position-y={0.85} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.8, 1.7, 24, 1, -Math.PI / 2 - 1.2, 2.4]} />
        <meshBasicMaterial color="#ffffff" transparent side={2} depthWrite={false} />
      </mesh>
      <group ref={item} position={[-0.28, 2.15, 0]}>
        <HeldItem />
      </group>
    </group>
  )
}
