import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { play, playAt, raiseDanger } from '../audio'
import type { SoundName } from '../audio/sounds'
import { bugs, type BugKind } from '../data/bugs'
import type { Island } from '../data/islands'
import { useGame } from '../store'
import { bugBodies } from './bugBodies'
import { createBug, stepBug, type Bug as BugState, type Mode } from './bugBrain'
import { hunters } from './combat'
import { labelTexture } from './labels'
import { Ball, Post } from './shapes'
import { toon } from './toon'
import { bugPositions, floorHeight, playerPosition } from './world'

/** Chance of a heart for a player who does not need one. A hurt player always gets one. */
const HEART_CHANCE = 0.45
/** Seconds the heart spends popping out, before it can be picked up. */
const HEART_POP = 0.8
const HEART_LIFETIME = 15

/** What each kind sounds like as it changes what it is doing. */
const calls: Record<BugKind['id'], Partial<Record<Mode, SoundName>>> = {
  null: { fade: 'vanish', windup: 'appear', attack: 'lunge' },
  race: { windup: 'buzz', attack: 'sting', tired: 'thud' },
  segfault: { windup: 'snap', attack: 'pounce', tired: 'thud' },
  leak: { windup: 'gurgle', attack: 'lunge', tired: 'splat' },
}

export function Bugs({ island }: { island: Island }) {
  return bugs.filter((bug) => bug.island === island.id).map((bug) => <Bug key={bug.id} id={bug.id} kind={bug.kind} />)
}

function Bug({ id, kind }: { id: string; kind: BugKind }) {
  const squashed = useGame((s) => s.squashed.includes(id))
  const position = bugPositions.get(id)!
  // Made afresh if `position` is replaced, as happens when an edit reloads world.ts. Otherwise the two would come apart,
  // and the health bar would stay behind where the bug started.
  const bug = useMemo(() => createBug(kind, position), [kind, position])
  const status = useRef<THREE.Group>(null)
  const shadow = useRef<THREE.Mesh>(null)
  /** Fraction on the health bar, which drains smoothly towards the real value. */
  const shownHealth = useRef(1)

  useFrame(({ camera }, frameDt) => {
    if (squashed || !status.current) return
    const dt = Math.min(frameDt, 0.05)
    const { phase, squash, hurt } = useGame.getState()
    if (phase === 'fainted') bug.hits = kind.hits
    const { mode, blocked } = bug
    const outcome = stepBug(bug, dt, phase === 'playing')
    if (bug.blocked > blocked && kind.id !== 'null') play(kind.id === 'race' ? 'dodge' : 'clank')
    if (bug.mode !== mode) {
      if (bug.mode === 'stunned') play('hit')
      else {
        const call = bug.mode === 'notice' ? 'notice' : calls[kind.id][bug.mode]
        if (call) playAt(call, position.x, position.z)
      }
    }
    if (bug.mode === 'idle' || outcome === 'squashed') hunters.delete(id)
    else hunters.add(id)
    if (bug.mode !== 'idle') raiseDanger()
    if (outcome === 'squashed') return squash(id)
    if (outcome > 0) hurt(outcome, kind.name)

    const s = status.current
    s.position.set(position.x, floorHeight(position.x, position.z) + bug.lift, position.z)
    s.position.y += kind.top * kind.scale * bug.size + 0.25
    s.quaternion.copy(camera.quaternion)
    s.visible = (bug.mode !== 'idle' || bug.hits < kind.hits) && bug.mode !== 'fade' && bug.mode !== 'hidden'
    const fill = s.getObjectByName('fill')!
    shownHealth.current = THREE.MathUtils.damp(shownHealth.current, bug.hits / kind.hits, 14, dt)
    fill.scale.x = shownHealth.current
    fill.position.x = (-BAR_WIDTH / 2) * (1 - shownHealth.current)

    // A Segmentation Fault's shadow waits where it is about to land, and grows as it comes down.
    if (shadow.current) {
      const { x, z } = bug.target
      const falling = bug.mode === 'attack'
      const near = falling ? 0.6 + 0.4 * Math.min(1, bug.time / 0.5) : 0.6 * Math.min(1, bug.time / 0.3)
      shadow.current.visible = falling || bug.mode === 'windup'
      if (shadow.current.visible) layShadow(shadow.current.geometry, x, z, near)
      ;(shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.4 * near
    }
  })

  if (squashed) {
    return (
      <>
        <Squashed kind={kind} at={position} />
        <HeartDrop at={position} />
      </>
    )
  }
  return (
    <>
      <Status ref={status} name={kind.name} />
      <BugBody bug={bug} />
      {kind.id === 'segfault' && (
        <mesh ref={shadow} visible={false} frustumCulled={false} renderOrder={2}>
          <ringGeometry args={[0, SHADOW_RADIUS, SHADOW_SIDES, SHADOW_RINGS]} />
          <meshBasicMaterial
            color="#0f1f2b"
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
          />
        </mesh>
      )}
    </>
  )
}

const SHADOW_RADIUS = 0.75
const SHADOW_SIDES = 28
const SHADOW_RINGS = 4

/** Drapes the shadow over the ground. A flat one would sink into the bumps and lose its edges. */
function layShadow({ attributes: { position } }: THREE.BufferGeometry, x: number, z: number, scale: number) {
  for (let i = 0; i < position.count; i++) {
    const r = (Math.floor(i / (SHADOW_SIDES + 1)) / SHADOW_RINGS) * SHADOW_RADIUS * scale
    const angle = ((i % (SHADOW_SIDES + 1)) / SHADOW_SIDES) * Math.PI * 2
    const px = x + Math.cos(angle) * r
    const pz = z + Math.sin(angle) * r
    position.setXYZ(i, px, floorHeight(px, pz) + 0.05, pz)
  }
  position.needsUpdate = true
}

/** Places the body, and shows the signals every kind shares: "!" on spotting the player, stars after an attack. */
function BugBody({ bug }: { bug: BugState }) {
  const { kind } = bug
  const root = useRef<THREE.Group>(null)
  const alarm = useRef<THREE.Group>(null)
  const dizzy = useRef<THREE.Group>(null)
  const Body = bugBodies[kind.id]

  useFrame(({ clock }) => {
    const { position, heading } = bug.body
    const t = clock.elapsedTime
    const r = root.current!
    const hop = bug.mode === 'notice' ? Math.sin((bug.time / 0.35) * Math.PI) * 0.35 : 0
    const shake = bug.mode === 'windup' ? Math.sin(t * 70) * 0.07 : 0
    r.position.set(position.x + shake, floorHeight(position.x, position.z) + hop + bug.lift, position.z)
    r.rotation.y = heading
    r.scale.setScalar(kind.scale * bug.size)
    if (bug.mode === 'stunned') r.scale.y *= 0.55
    alarm.current!.visible = bug.mode === 'notice'
    dizzy.current!.visible = bug.mode === 'tired'
    dizzy.current!.rotation.y = t * 6
  })

  return (
    <group ref={root}>
      <Body bug={bug} />
      <group ref={alarm} visible={false} position={[0.55, kind.top, 0]}>
        <Post color="#f0392b" at={[0, 0.12, 0]} r={0.05} top={0.09} h={0.36} />
        <Ball color="#f0392b" at={[0, -0.18, 0]} r={0.07} />
      </group>
      <group ref={dizzy} visible={false} position-y={kind.top}>
        {[0, 1, 2].map((i) => (
          <Ball key={i} color="#ffd23f" r={0.08} at={[Math.sin(i * 2.1) * 0.4, 0, Math.cos(i * 2.1) * 0.4]} />
        ))}
      </group>
    </group>
  )
}

const BAR_WIDTH = 0.9
const BAR_HEIGHT = 0.13

/** Name and health. The `fill` child is resized every frame to match the health left. */
function Status({ ref, name }: { ref: React.Ref<THREE.Group>; name: string }) {
  const texture = useMemo(() => labelTexture(name), [name])
  return (
    <group ref={ref} visible={false}>
      <mesh position-y={0.28}>
        <planeGeometry args={[2.6, 0.406]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} />
      </mesh>
      <mesh>
        <planeGeometry args={[BAR_WIDTH + 0.1, BAR_HEIGHT + 0.1]} />
        <meshBasicMaterial color="#2b1a10" />
      </mesh>
      <mesh name="fill" position-z={0.02}>
        <planeGeometry args={[BAR_WIDTH, BAR_HEIGHT]} />
        <meshBasicMaterial color="#ff4a3a" />
      </mesh>
    </group>
  )
}

/** The same outline as the hearts in HUD.tsx, puffed up. About half a unit wide. */
function createHeart() {
  const shape = new THREE.Shape()
  shape.moveTo(0, -0.24)
  shape.bezierCurveTo(-0.17, -0.1, -0.25, -0.02, -0.25, 0.08)
  shape.bezierCurveTo(-0.25, 0.16, -0.19, 0.22, -0.12, 0.22)
  shape.bezierCurveTo(-0.07, 0.22, -0.02, 0.17, 0, 0.09)
  shape.bezierCurveTo(0.02, 0.17, 0.07, 0.22, 0.12, 0.22)
  shape.bezierCurveTo(0.19, 0.22, 0.25, 0.16, 0.25, 0.08)
  shape.bezierCurveTo(0.25, -0.02, 0.17, -0.1, 0, -0.24)
  const puff = { bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 5 }
  return new THREE.ExtrudeGeometry(shape, { depth: 0.06, curveSegments: 12, ...puff }).translate(0, 0, -0.03)
}
const heartShape = createHeart()

/** Squashed bugs leave hearts behind. */
function HeartDrop({ at }: { at: THREE.Vector3 }) {
  const [here, setHere] = useState(() => {
    const { hearts, maxHearts } = useGame.getState()
    return hearts < maxHearts || Math.random() < HEART_CHANCE
  })
  const heart = useRef<THREE.Group>(null)
  const age = useRef(0)
  useFrame(({ clock }, dt) => {
    if (!heart.current) return
    const { phase, hearts, maxHearts, heal } = useGame.getState()
    if (phase !== 'playing') return
    // The first frame after a while in another tab is a very long one.
    age.current += Math.min(dt, 0.05)
    const pop = Math.min(1, age.current / HEART_POP)
    heart.current.position.y = 0.7 * pop + Math.sin(pop * Math.PI) * 1.6 + Math.sin(clock.elapsedTime * 4) * 0.08
    heart.current.scale.setScalar(1.7 * Math.min(1, pop * 3))
    // Leans back to face the camera, and sways. Spinning would hide its shape half the time.
    heart.current.rotation.set(-0.55, Math.sin(clock.elapsedTime * 2.5) * 0.45, 0)
    // Blink before disappearing.
    heart.current.visible = age.current < HEART_LIFETIME - 3 || Math.floor(age.current * 8) % 2 === 0
    const near = Math.hypot(playerPosition.x - at.x, playerPosition.z - at.z) < 1
    if (near && pop === 1 && hearts < maxHearts) {
      heal(1)
      setHere(false)
    } else if (age.current > HEART_LIFETIME) setHere(false)
  })
  if (!here) return null
  return (
    <group position={[at.x, floorHeight(at.x, at.z), at.z]}>
      <group ref={heart} scale={0.001}>
        <mesh geometry={heartShape} material={toon('#f0392b')} castShadow />
      </group>
    </group>
  )
}

const PUFF_SECONDS = 0.5
const LABEL_SECONDS = 2.2

/** A puff of smoke and a "squashed!" label, then nothing. */
function Squashed({ kind, at }: { kind: BugKind; at: THREE.Vector3 }) {
  const [done, setDone] = useState(false)
  const age = useRef(0)
  const puff = useRef<THREE.Group>(null)
  const label = useRef<THREE.Sprite>(null)
  const texture = useMemo(() => labelTexture(`${kind.name} squashed!`), [kind])

  useFrame((_, dt) => {
    if (done || !label.current || !puff.current) return
    // The first frame after a while in another tab is a very long one.
    age.current += Math.min(dt, 0.05)
    const p = Math.min(1, age.current / PUFF_SECONDS)
    puff.current.children.forEach((cloud, i) => {
      const a = (i / 8) * Math.PI * 2
      const reach = (1 - (1 - p) ** 2) * 1.1
      cloud.position.set(Math.cos(a) * reach, 0.35 + p * 0.5, Math.sin(a) * reach)
      cloud.scale.setScalar(Math.max(0.001, 1 - p))
    })
    const l = Math.min(1, age.current / LABEL_SECONDS)
    label.current.position.y = 1.3 + l * 0.9
    label.current.material.opacity = Math.min(1, (1 - l) * 3)
    if (l === 1) setDone(true)
  })

  if (done) return null
  return (
    <group position={[at.x, floorHeight(at.x, at.z), at.z]}>
      <group ref={puff}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.3, 10, 8]} />
            <meshBasicMaterial color={i % 2 ? '#ffffff' : '#fff0b8'} />
          </mesh>
        ))}
      </group>
      <sprite ref={label} scale={[4, 0.625, 1]} renderOrder={10}>
        <spriteMaterial map={texture} transparent depthTest={false} />
      </sprite>
    </group>
  )
}
