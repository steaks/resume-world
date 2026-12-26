import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils, type Group, type Texture } from 'three'
import { createPage, NOTES, PAGE } from './frontPage'
import { Box, Post, Ring } from './shapes'
import { Sign } from './Sign'
import { toon } from './toon'

/** A giant front page. Seen through the lens sliding over it, it has been fact-checked. Colliders live in world.ts. */
export function Krunkite() {
  const page = useMemo(() => createPage(false), [])
  return (
    <group>
      <group position={[0, 0, -0.6]}>
        <Box color="#8d99a6" at={[0, 0.3, 0.1]} size={[5.2, 0.8, 1.2]} />
        <group position={[0, 0.34, 0.71]}>
          <Sign text="KRUNKITE" width={3.4} height={0.62} />
        </group>
        {/* Leans back a little to face the camera. */}
        <group position={[0, 0.72 + HEIGHT / 2, 0]} rotation-x={-0.12}>
          {[-1.7, 1.7].map((x) => (
            <Post key={x} color="#6b4226" at={[x, -0.2, -0.35]} r={0.12} h={4.4} />
          ))}
          <FrontPage page={page} />
        </group>
      </group>
      <NewspaperStack page={page} />
    </group>
  )
}

/** Pixels per world unit. */
const DETAIL = 200
const WIDTH = PAGE.width / DETAIL
const HEIGHT = PAGE.height / DETAIL
const LENS_RADIUS = 0.95
const MAGNIFY = 1.15
const SECONDS_PER_NOTE = 3.2

function FrontPage({ page }: { page: Texture }) {
  const checkedPage = useMemo(() => createPage(true), [])
  const lens = useRef<Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime / SECONDS_PER_NOTE
    const stop = Math.floor(t)
    // Rests at each note, then glides on to the next.
    const glide = MathUtils.smootherstep(t - stop, 0.65, 1)
    const from = NOTES[stop % NOTES.length]
    const to = NOTES[(stop + 1) % NOTES.length]
    const x = MathUtils.lerp(from.x, to.x, glide) / DETAIL - WIDTH / 2
    const y = HEIGHT / 2 - MathUtils.lerp(from.y, to.y, glide) / DETAIL
    lens.current!.position.set(x, y, 0.3)
    // The glass shows the same part of the checked page, a little larger.
    const seen = LENS_RADIUS / MAGNIFY
    checkedPage.repeat.set((seen * 2) / WIDTH, (seen * 2) / HEIGHT)
    checkedPage.offset.set((x - seen) / WIDTH + 0.5, (y - seen) / HEIGHT + 0.5)
  })
  return (
    <>
      {/* The pages behind stick out a little. */}
      <Box color="#c9c0ac" at={[0.1, -0.06, -0.13]} rotate={[0, 0, -0.025]} size={[WIDTH, HEIGHT, 0.08]} />
      <Box color="#dcd4c2" at={[0, 0, -0.05]} size={[WIDTH + 0.08, HEIGHT + 0.08, 0.08]} />
      <mesh>
        <planeGeometry args={[WIDTH, HEIGHT]} />
        <meshBasicMaterial map={page} />
      </mesh>
      <group ref={lens}>
        <mesh>
          <circleGeometry args={[LENS_RADIUS, 40]} />
          <meshBasicMaterial map={checkedPage} />
        </mesh>
        <Ring color="#f5b829" r={LENS_RADIUS} tube={0.11} />
        <group rotation-z={1.1}>
          <Post color="#a8432f" at={[0, -LENS_RADIUS - 0.6, 0]} r={0.15} top={0.11} h={1.1} />
        </group>
      </group>
    </>
  )
}

function NewspaperStack({ page }: { page: Texture }) {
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
      <mesh position-y={0.886} rotation={[-Math.PI / 2, 0, 1.05]}>
        <planeGeometry args={[0.95, 0.7]} />
        <meshBasicMaterial map={page} />
      </mesh>
    </group>
  )
}
