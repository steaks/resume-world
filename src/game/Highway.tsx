import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { play } from '../audio'
import { useGame } from '../store'
import { burst } from './party'
import {
  arrival,
  DECK,
  driveOn,
  finish,
  HALF_WIDTH,
  keys,
  lines,
  median,
  ROAD_END,
  start,
  stepTrip,
  trip,
  vehicles,
  type VehicleKind,
} from './road'
import { Ball, Box, Post, Ring } from './shapes'
import { Sign } from './Sign'
import { toon, toonRamp } from './toon'
import { playerPosition } from './world'

type Part = [color: string, at: [number, number, number], size: [number, number, number]]

const GLASS = '#a9e4f2'
const TYRE = '#26190f'
const wheelsAt = (xs: number[], z: number): Part[] =>
  xs.flatMap((x) => [-z, z].map((side): Part => [TYRE, [x, 0.28, side], [0.56, 0.56, 0.2]]))

/** Both face +x. Every vehicle has its own colour of paint, and the trim is the same on all of them. */
const models: Record<VehicleKind, { paint: Part[]; trim: Part[] }> = {
  car: {
    paint: [
      ['#ffffff', [0, 0.6, 0], [2.5, 0.5, 1.2]],
      ['#ffffff', [-0.1, 1.03, 0], [1.35, 0.5, 1.05]],
    ],
    trim: [
      [GLASS, [-0.1, 1.03, 0], [1.12, 0.34, 1.1]],
      [GLASS, [-0.1, 1.03, 0], [1.4, 0.34, 0.86]],
      ['#ffe08a', [1.24, 0.65, 0], [0.06, 0.16, 0.9]],
      ['#c0392b', [-1.24, 0.65, 0], [0.06, 0.14, 0.9]],
      ...wheelsAt([-0.8, 0.8], 0.56),
    ],
  },
  truck: {
    paint: [['#ffffff', [1.75, 1, 0], [1.25, 1.25, 1.3]]],
    trim: [
      ['#f7f9fb', [-0.65, 1.35, 0], [3.5, 1.9, 1.4]],
      [GLASS, [2, 1.25, 0], [0.8, 0.45, 1.34]],
      ['#ffe08a', [2.38, 0.65, 0], [0.06, 0.18, 1]],
      ['#4a5462', [0, 0.42, 0], [4.6, 0.16, 1.1]],
      ...wheelsAt([-1.8, -1, 1.7], 0.62),
    ],
  },
}
const paints = ['#e05a47', '#35b6e6', '#ffd23f', '#2b9c5e', '#b58cff', '#ff9d3b', '#ffffff'].map(
  (c) => new THREE.Color(c),
)

/** Joins the parts, so that they are drawn in one go for all the vehicles of a kind. */
function build(parts: Part[]) {
  return mergeGeometries(
    parts.map(([color, at, size]) => {
      const box = new THREE.BoxGeometry(...size).translate(...at)
      const { r, g, b } = new THREE.Color(color)
      const colors = Array.from({ length: box.attributes.position.count }, () => [r, g, b]).flat()
      return box.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    }),
  )
}

function Vehicles({ kind }: { kind: VehicleKind }) {
  const paint = useRef<THREE.InstancedMesh>(null)
  const trim = useRef<THREE.InstancedMesh>(null)
  const mine = useMemo(() => vehicles.filter((v) => v.kind === kind), [kind])
  const paintwork = useMemo(() => build(models[kind].paint), [kind])
  const trimmings = useMemo(() => build(models[kind].trim), [kind])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useLayoutEffect(() => {
    mine.forEach((_, i) => paint.current!.setColorAt(i, paints[(i * 3) % paints.length]))
    paint.current!.instanceColor!.needsUpdate = true
  }, [mine])
  useFrame(({ clock }) => {
    mine.forEach((v, i) => {
      dummy.position.set(v.x, DECK + Math.abs(Math.sin(clock.elapsedTime * 9 + i)) * 0.04, v.z)
      dummy.rotation.y = v.way > 0 ? 0 : Math.PI
      dummy.updateMatrix()
      paint.current!.setMatrixAt(i, dummy.matrix)
      trim.current!.setMatrixAt(i, dummy.matrix)
    })
    paint.current!.instanceMatrix.needsUpdate = true
    trim.current!.instanceMatrix.needsUpdate = true
  })
  return [
    { ref: paint, geometry: paintwork },
    { ref: trim, geometry: trimmings },
  ].map(({ ref, geometry }, i) => (
    <instancedMesh
      key={i}
      ref={ref}
      args={[geometry, undefined, mine.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    >
      <meshToonMaterial vertexColors gradientMap={toonRamp} />
    </instancedMesh>
  ))
}

/** The broken white lines between lanes. */
function Dashes() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const spots = useMemo(
    () => lines.flatMap((z) => Array.from({ length: Math.floor((ROAD_END * 2) / 3) }, (_, i) => [i * 3 - ROAD_END, z])),
    [],
  )
  useLayoutEffect(() => {
    const at = new THREE.Matrix4()
    spots.forEach(([x, z], i) => mesh.current!.setMatrixAt(i, at.makeTranslation(x, DECK + 0.01, z)))
    mesh.current!.instanceMatrix.needsUpdate = true
  }, [spots])
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, spots.length]}
      material={toon('#ffffff')}
      receiveShadow
      frustumCulled={false}
    >
      <boxGeometry args={[1.3, 0.02, 0.12]} />
    </instancedMesh>
  )
}

/** A long slab with its top at the level of the road, or a little above. */
function Strip({ color, near, far, raise = 0 }: { color: string; near: number; far: number; raise?: number }) {
  return (
    <mesh material={toon(color)} position={[0, DECK - 1 + raise / 2, (near + far) / 2]} receiveShadow>
      <boxGeometry args={[ROAD_END * 2, 2 + raise, near - far]} />
    </mesh>
  )
}

/** Eight lanes of traffic, with a grassy strip to rest on. Only here while the player is. */
export function Highway() {
  useFrame((_, frameDt) => {
    const dt = Math.min(frameDt, 0.05)
    const { phase, away, travel, grabKeys } = useGame.getState()
    if (away !== 'highway' || (phase !== 'playing' && phase !== 'travelling')) return
    driveOn(dt)
    if (phase !== 'playing') return
    const event = stepTrip(playerPosition, dt)
    if (event === 'hit') {
      play('honk')
      play('hit')
    } else if (event === 'found') {
      play('cheer')
      burst(playerPosition.x, DECK + 1.5, playerPosition.z)
      grabKeys()
    } else if (event === 'done' || event === 'left') travel(null)
  })
  return (
    <group>
      <Strip color="#d9cdb4" near={start.near + 1} far={start.far} raise={0.02} />
      <Strip color="#4a5462" near={start.far} far={median.near} />
      <Strip color="#7fcf5c" near={median.near} far={median.far} raise={0.02} />
      <Strip color="#4a5462" near={median.far} far={finish.near} />
      <Strip color="#7fcf5c" near={finish.near} far={finish.far} raise={0.02} />
      <Dashes />
      <Vehicles kind="car" />
      <Vehicles kind="truck" />
      {/* Bushes mark how far to either side the player can go. */}
      {[start.near - 1.2, (median.near + median.far) / 2, finish.near - 2].flatMap((z) =>
        [-1, 1].map((side) => (
          <group key={`${z}${side}`} position={[side * (HALF_WIDTH + 1.2), DECK, z]}>
            <Ball color="#2f9e5b" at={[0, 0.4, 0]} r={0.75} />
            <Ball color="#46b868" at={[side * 1, 0.35, 0.2]} r={0.6} />
          </group>
        )),
      )}
      <group position={[-3.4, DECK, arrival.z + 1]}>
        <Board text="↓ BACK TO MILES" />
      </group>
      <Keys />
    </group>
  )
}

/** Miles's keys. They wait across the road, then float over whoever has picked them up. */
function Keys() {
  const root = useRef<THREE.Group>(null)
  const halo = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const { x, z } = trip.found ? playerPosition : keys
    root.current!.position.set(x, DECK + (trip.found ? 2.75 : 1.35) + Math.sin(t * 3) * 0.12, z)
    root.current!.rotation.y = Math.sin(t * 1.6) * 0.7
    halo.current!.visible = !trip.found
    halo.current!.scale.setScalar(1 + Math.sin(t * 4) * 0.12)
  })
  return (
    <>
      <mesh ref={halo} position={[keys.x, DECK + 0.04, keys.z]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.75, 0.95, 32]} />
        <meshBasicMaterial color="#ffd23f" />
      </mesh>
      <group ref={root}>
        <Ring color="#8d99a6" at={[0, 0.5, 0]} r={0.3} tube={0.05} />
        {[
          { color: '#f5b829', tilt: 0.35, z: 0.06 },
          { color: '#b4bdc7', tilt: -0.35, z: -0.06 },
        ].map(({ color, tilt, z }) => (
          <group key={color} position={[0, 0.24, z]} rotation-z={tilt}>
            <Ring color={color} at={[0, -0.16, 0]} r={0.17} tube={0.07} />
            <Box color={color} at={[0, -0.62, 0]} size={[0.12, 0.62, 0.09]} />
            <Box color={color} at={[0.13, -0.68, 0]} size={[0.16, 0.09, 0.09]} />
            <Box color={color} at={[0.13, -0.86, 0]} size={[0.16, 0.09, 0.09]} />
          </group>
        ))}
      </group>
    </>
  )
}

function Board({ text }: { text: string }) {
  return (
    <>
      <Post color="#8a5a3b" at={[0, 0.6, -0.08]} r={0.09} h={1.2} />
      <Box color="#6b4226" at={[0, 1.35, 0]} size={[2.9, 0.68, 0.1]} />
      <group position={[0, 1.35, 0.06]}>
        <Sign text={text} width={2.76} height={0.56} />
      </group>
    </>
  )
}
