import { Fragment, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MathUtils, Vector3, type DirectionalLight, type Fog } from 'three'
import { islands, type Island } from '../data/islands'
import { landmarks } from '../data/landmarks'
import { useGame, type Phase } from '../store'
import { Bugs } from './Bugs'
import { Building } from './buildings'
import { Chest } from './Chest'
import { Land, Sea } from './Island'
import { Npcs } from './Npcs'
import { Thumbnails } from './Thumbnails'
import { Player } from './Player'
import { Puddles } from './Spills'
import { Box, Post } from './shapes'
import { Sign, useFittedWidth } from './Sign'
import { IslandName, IslandPicker, Lift } from './Title'
import { boards, groundHeight, inland, nearestIsland, npcPositions, playerPosition, signposts } from './world'
import { toon } from './toon'

const isOn = (island: Island) => (spot: { x: number; z: number }) => nearestIsland(spot.x, spot.z) === island

const SKY = '#a5e3f5'

export function Scene() {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      flat
      camera={{ fov: 38, near: 0.5, far: 1800, position: [0, 129, 105] }}
      aria-label="A small 3D island to explore"
    >
      <color attach="background" args={[SKY]} />
      <fog attach="fog" args={[SKY, 60, 150]} />
      <hemisphereLight args={['#ffffff', '#b9d99a', 1.5]} />
      <Sun />
      <Sea />
      {islands.map((island) => (
        <Lift key={island.id} island={island}>
          <Land island={island} />
          {landmarks
            .filter((l) => l.island === island.id)
            .map((l) => (
              <Fragment key={l.id}>
                <Building landmark={l} />
                <Chest landmark={l} />
              </Fragment>
            ))}
          {signposts.filter(isOn(island)).map((s) => (
            <Signpost key={s.lines[0]} {...s} />
          ))}
          {boards.filter(isOn(island)).map((b) => (
            <Board key={b.text} {...b} />
          ))}
          <Npcs island={island} />
          <Bugs island={island} />
          <IslandName island={island} />
        </Lift>
      ))}
      <Puddles />
      <IslandPicker />
      <AreaWatcher />
      <Thumbnails />
      {/* On the title screen, the player stands on the first island. */}
      <Lift island={islands[0]}>
        <Player />
      </Lift>
      <FollowCamera />
      <Sharpness />
    </Canvas>
  )
}

/** The title shot is centred on all the islands, not the player. */
const worldCentre = {
  x: (Math.min(...islands.map((i) => i.x - i.radius)) + Math.max(...islands.map((i) => i.x + i.radius))) / 2,
  z: -26,
}

/** Where the camera is looking. The sun follows it so shadows stay sharp across the island. */
const focus = new Vector3(worldCentre.x, 1, worldCentre.z)

function Sun() {
  const light = useRef<DirectionalLight>(null)
  useFrame(({ scene }) => {
    if (!light.current) return
    // Move in steps so that shadow edges do not shimmer while walking.
    const x = Math.round(focus.x / 4) * 4
    const z = Math.round(focus.z / 4) * 4
    light.current.position.set(x - 14, 26, z + 14)
    light.current.target.position.set(x, 0, z)
    if (!light.current.target.parent) scene.add(light.current.target)
  })
  return (
    <directionalLight
      ref={light}
      intensity={2.1}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-30}
      shadow-camera-right={30}
      shadow-camera-top={30}
      shadow-camera-bottom={-30}
      shadow-camera-far={90}
      shadow-normalBias={0.05}
    />
  )
}

function Board({ x, z, text }: { x: number; z: number; text: string }) {
  return (
    <group position={[x, groundHeight(x, z), z]}>
      {[-2.4, 2.4].map((px) => (
        <Post key={px} color="#6b4226" at={[px, 1.4, 0]} r={0.14} h={2.8} />
      ))}
      <Box color="#6b4226" at={[0, 2.3, 0.05]} size={[5.6, 1.1, 0.16]} />
      <group position={[0, 2.3, 0.15]}>
        <Sign text={text} width={5.4} height={0.92} />
      </group>
    </group>
  )
}

/** Announces each island as the player arrives. */
function AreaWatcher() {
  useFrame(() => {
    const { x, z } = playerPosition
    if (inland(x, z) > 2) useGame.getState().enterArea(nearestIsland(x, z).name)
  })
  return null
}

function Signpost({ x, z, lines, width = 3, tall = 0.68, fit }: (typeof signposts)[number]) {
  const top = 0.7 + lines.length * tall
  return (
    <group position={[x, groundHeight(x, z), z]}>
      <mesh material={toon('#8a5a3b')} position-y={top / 2} castShadow>
        <cylinderGeometry args={[0.08, 0.1, top, 6]} />
      </mesh>
      {lines.map((line, i) => (
        <group key={line} position={[0, top + 0.01 - (i + 0.5) * tall, 0.06]}>
          {fit ? <FittedPlank text={line} tall={tall} /> : <Plank text={line} width={width} tall={tall} />}
        </group>
      ))}
    </group>
  )
}

function Plank({ text, width, tall, pixels }: { text: string; width: number; tall: number; pixels?: number }) {
  return (
    <>
      <mesh material={toon('#6b4226')} castShadow>
        <boxGeometry args={[width, tall - 0.04, 0.1]} />
      </mesh>
      <group position-z={0.06}>
        <Sign text={text} width={width - 0.12} height={tall - 0.14} pixels={pixels} />
      </group>
    </>
  )
}

function FittedPlank({ text, tall }: { text: string; tall: number }) {
  const width = useFittedWidth(text, tall - 0.14)
  return <Plank text={text} width={width + 0.12} tall={tall} pixels={Math.round(width * 170)} />
}

/** Height above and distance behind the player. The viewing direction never changes, only the zoom. */
const framing: Record<Phase, [height: number, distance: number]> = {
  title: [128, 131],
  playing: [10.5, 13],
  fainted: [6, 8.5],
  talking: [5.5, 8],
  opening: [4.2, 6.5],
  banner: [4.2, 6.5],
  panel: [10.5, 13],
  finale: [24, 30],
  map: [10.5, 13],
  treasures: [10.5, 13],
}

/** Frames a second below which a phone is struggling. Under 30, which is as fast as some go to save power. */
const TOO_SLOW = 26

/** Draws fewer pixels on phones that cannot keep up. */
function Sharpness() {
  const setDpr = useThree((s) => s.setDpr)
  const timing = useRef({ frames: 0, seconds: 0 })
  useFrame(({ gl }, dt) => {
    const t = timing.current
    const { touch, phase } = useGame.getState()
    // Long gaps are the player switching away, not slowness.
    if (!touch || phase !== 'playing' || dt > 0.5) return
    t.frames++
    t.seconds += dt
    if (t.seconds < 3) return
    const dpr = gl.getPixelRatio()
    if (t.frames / t.seconds < TOO_SLOW && dpr > 1) setDpr(Math.max(1, dpr * 0.75))
    timing.current = { frames: 0, seconds: 0 }
  })
  return null
}

function FollowCamera() {
  const zoom = useRef<{ height: number; distance: number } | null>(null)
  useFrame(({ camera, scene, size }, frameDt) => {
    const dt = Math.min(frameDt, 0.05)
    const { phase, talk } = useGame.getState()
    const [height, distance] = framing[phase]
    const onTitle = phase === 'title'
    // Narrow windows need to stand further back to fit every island in.
    const aspect = size.width / size.height
    // So do upright phones, to see what is either side of the player.
    const upright = MathUtils.clamp(0.8 / aspect, 1, 1.65)
    const fit = onTitle ? Math.max(1, 1.65 / aspect) : upright
    // The first picture is already framed, rather than drifting into place.
    const z = (zoom.current ??= { height: height * fit, distance: distance * fit })
    // Take the long flight down from the title slowly.
    const landing = z.distance > 20 * upright
    const pace = landing ? 1.7 : 3
    z.height = MathUtils.damp(z.height, height * fit, pace, dt)
    z.distance = MathUtils.damp(z.distance, distance * fit, pace, dt)
    const fog = scene.fog as Fog
    fog.near = 60 + z.distance * 1.5
    fog.far = 150 + z.distance * 3

    const f = focus
    // Frame both people in a conversation.
    const partner = talk ? npcPositions.get(talk.npcId)! : playerPosition
    const targetX = (playerPosition.x + partner.x) / 2
    // Aim lower while talking so that the dialogue box does not cover them.
    // The same for treasures and fainting on a phone on its side, where the message fills half the screen.
    const showing = phase === 'opening' || phase === 'banner' || phase === 'fainted'
    const lower = talk ? 2.6 : showing && size.height < 500 ? 2.2 : 0
    const targetZ = (playerPosition.z + partner.z) / 2 + lower
    const follow = onTitle || landing ? 2.4 : 6
    f.x = MathUtils.damp(f.x, onTitle ? worldCentre.x : targetX, follow, dt)
    f.y = MathUtils.damp(f.y, playerPosition.y + 1, follow, dt)
    f.z = MathUtils.damp(f.z, onTitle ? worldCentre.z : targetZ - 0.8, follow, dt)

    camera.position.set(f.x, f.y + z.height, f.z + z.distance)
    camera.lookAt(f)
  })
  return null
}
