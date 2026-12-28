import { Fragment, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Box3, MathUtils, OrthographicCamera, PerspectiveCamera, Vector3, type DirectionalLight, type Fog } from 'three'
import { islands, type Island } from '../data/islands'
import { landmarks } from '../data/landmarks'
import { useGame, type Phase } from '../store'
import { Bugs } from './Bugs'
import { Building } from './buildings'
import { Chest } from './Chest'
import { Confetti } from './Confetti'
import { Ducklings } from './Ducklings'
import { Highway } from './Highway'
import { Land, Sea } from './Island'
import { Wall } from './Wall'
import { Npcs } from './Npcs'
import { Thumbnails } from './Thumbnails'
import { Player } from './Player'
import { Puddles } from './Spills'
import { Box, Post } from './shapes'
import { Sign } from './Sign'
import { IslandName, IslandPicker, Lift } from './Title'
import { match } from './tennis'
import { boards, court, groundHeight, inland, nearestIsland, npcPositions, playerPosition, signposts } from './world'
import { toon } from './toon'
import { view } from './view'

const isOn = (island: Island) => (spot: { x: number; z: number }) => nearestIsland(spot.x, spot.z) === island

const SKY = '#a5e3f5'
const FOV = 38

export function Scene() {
  // From the highway or the wall, the islands would be smudges on the horizon.
  const away = useGame((s) => s.away)
  return (
    <Canvas
      className="world"
      shadows="percentage"
      dpr={[1, 2]}
      flat
      camera={{ fov: FOV, near: 0.5, far: 1800, position: [0, 129, 105] }}
      aria-label="A small 3D island to explore"
    >
      <color attach="background" args={[SKY]} />
      <fog attach="fog" args={[SKY, 60, 150]} />
      <hemisphereLight args={['#ffffff', '#b9d99a', 1.5]} />
      <Sun />
      <Sea />
      <group visible={!away}>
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
            {island.id === 'opensource' && <Ducklings />}
            <IslandName island={island} />
          </Lift>
        ))}
      </group>
      <Puddles />
      <Confetti />
      <IslandPicker />
      <Trip />
      <AreaWatcher />
      <Thumbnails />
      {/* On the title screen, the player stands on the first island. */}
      <Lift island={islands[0]}>
        <Player />
      </Lift>
      <FollowCamera />
      <Sharpness />
      <Curtain />
    </Canvas>
  )
}

/** These places are only built once the player sets off, behind the closed curtain. */
function Trip() {
  const away = useGame((s) => s.away)
  return away === 'highway' ? <Highway /> : away === 'wall' ? <Wall /> : null
}

/** The title shot is centred on all the islands, not the player. */
const worldCentre = {
  x: (Math.min(...islands.map((i) => i.x - i.radius)) + Math.max(...islands.map((i) => i.x + i.radius))) / 2,
  z: -26,
}

/** Where the camera is looking. The sun follows it so shadows stay sharp across the island. */
const focus = new Vector3(worldCentre.x, 1, worldCentre.z)

const SUN: [x: number, y: number, z: number] = [-14, 26, 14]
/** Reach of the shadows from high up, and the most they ever cover. */
const SHADOW_REACH = 30
/** The sun moves in steps of this. */
const SUN_STEP = 4
/** Room for tall things just out of view whose shadows reach into it. */
const SHADOW_MARGIN = SUN_STEP / 2 + 3

/** The part of the ground on screen during play, as the sun sees it, so that nothing else has to cast a shadow. */
function shadowsInView(aspect: number, [height, distance]: [number, number]) {
  const fit = uprightFit(aspect)
  const eye = new PerspectiveCamera(FOV, aspect)
  eye.position.set(0, height * fit, distance * fit)
  eye.lookAt(0, 0, 0)
  eye.updateMatrixWorld()
  const sun = new OrthographicCamera()
  sun.position.set(...SUN)
  sun.lookAt(0, 0, 0)
  sun.updateMatrixWorld()
  const box = new Box3()
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const ray = new Vector3(x, y, 0.5).unproject(eye).sub(eye.position)
    // Down to a little below the player's feet.
    const corner = ray.multiplyScalar(-(eye.position.y + 1.5) / ray.y).add(eye.position)
    box.expandByPoint(sun.worldToLocal(corner))
  }
  const within = (n: number) => MathUtils.clamp(n, -SHADOW_REACH, SHADOW_REACH)
  return {
    left: within(box.min.x - SHADOW_MARGIN),
    right: within(box.max.x + SHADOW_MARGIN),
    bottom: within(box.min.y - SHADOW_MARGIN),
    top: within(box.max.y + SHADOW_MARGIN),
  }
}

function Sun() {
  const light = useRef<DirectionalLight>(null)
  const aspect = useThree((s) => s.size.width / s.size.height)
  const away = useGame((s) => s.away)
  const inView = useMemo(() => shadowsInView(aspect, away ? tripFraming[away] : framing.playing), [aspect, away])
  useFrame(({ scene }) => {
    if (!light.current) return
    // Move in steps so that shadow edges do not shimmer while walking.
    const x = Math.round(focus.x / SUN_STEP) * SUN_STEP
    const z = Math.round(focus.z / SUN_STEP) * SUN_STEP
    // Climbs the wall with the player.
    const y = away === 'wall' ? Math.round(focus.y / SUN_STEP) * SUN_STEP : 0
    light.current.position.set(x + SUN[0], y + SUN[1], z + SUN[2])
    light.current.target.position.set(x, y, z)
    if (!light.current.target.parent) scene.add(light.current.target)

    const { camera } = light.current.shadow
    const area = view.highUp || away === 'wall' ? everywhere : inView
    if (camera.left !== area.left || camera.top !== area.top) {
      Object.assign(camera, area)
      camera.updateProjectionMatrix()
    }
  })
  return (
    <directionalLight
      ref={light}
      intensity={2.1}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-far={90}
      shadow-normalBias={0.05}
    />
  )
}

const everywhere = { left: -SHADOW_REACH, right: SHADOW_REACH, bottom: -SHADOW_REACH, top: SHADOW_REACH }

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

function Signpost({ x, z, lines, width = 3, tall = 0.68, wide }: (typeof signposts)[number]) {
  const top = 0.7 + lines.length * tall
  const feet = wide ? [-width / 2 + 0.3, width / 2 - 0.3] : [0]
  return (
    <group position={[x, groundHeight(x, z), z]}>
      {feet.map((foot) => (
        // Reaches underground, in case the ground slopes.
        <mesh key={foot} material={toon('#8a5a3b')} position={[foot, top / 2 - 0.2, -0.08]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, top + 0.4, 6]} />
        </mesh>
      ))}
      {lines.map((line, i) => (
        <group key={line} position={[0, top + 0.01 - (i + 0.5) * tall, 0.06]}>
          <Plank text={line} width={width} tall={tall} pixels={wide ? Math.round(width * 170) : undefined} />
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

/** Height above and distance behind the player. The viewing direction never changes, only the zoom. */
const framing: Record<Phase, [height: number, distance: number]> = {
  title: [128, 131],
  playing: [10.5, 13],
  travelling: [10.5, 13],
  fainted: [6, 8.5],
  talking: [5.5, 8],
  opening: [4.2, 6.5],
  banner: [4.2, 6.5],
  panel: [10.5, 13],
  finale: [24, 30],
  map: [10.5, 13],
  treasures: [10.5, 13],
  controls: [10.5, 13],
}

/** Further back, to see what is coming. The wall is seen from the front. */
const tripFraming: Record<'highway' | 'wall', [height: number, distance: number]> = {
  highway: [15.5, 15],
  wall: [1.5, 21],
}

/** Shows the world once it has been drawn. The first frames are slow, and the signs are still being painted. */
function Curtain() {
  const frames = useRef(0)
  useFrame(() => {
    if (++frames.current === 3) document.documentElement.classList.add('drawn')
  })
  return null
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

/** Upright phones stand further back, to see what is either side of the player. */
const uprightFit = (aspect: number) => MathUtils.clamp(0.8 / aspect, 1, 1.65)

/** From the net to just behind a tennis player, with room for their racket. */
const HALF_COURT = 5.6

/** How much further back to stand than usual, to see both ends of the tennis court. */
function courtFit(aspect: number) {
  const [height, distance] = framing.playing
  const halfWidth = Math.tan(MathUtils.degToRad(FOV / 2)) * Math.hypot(height, distance) * aspect
  return HALF_COURT / halfWidth
}

function FollowCamera() {
  const zoom = useRef<{ height: number; distance: number } | null>(null)
  useFrame(({ camera, scene, size }, frameDt) => {
    const dt = Math.min(frameDt, 0.05)
    const { phase, talk, away } = useGame.getState()
    const [height, distance] = away ? tripFraming[away] : framing[phase]
    const onTitle = phase === 'title'
    // Narrow windows need to stand further back to fit every island in.
    const aspect = size.width / size.height
    const upright = uprightFit(aspect)
    // Upright phones only fit the opponent in by standing back from the whole court.
    const wholeCourt = match.side !== 0 && phase === 'playing' && courtFit(aspect) > upright
    const fit = onTitle ? Math.max(1, 1.65 / aspect) : wholeCourt ? courtFit(aspect) : upright
    // The first picture is already framed, rather than drifting into place.
    const z = (zoom.current ??= { height: height * fit, distance: distance * fit })
    // Take the long flight down from the title slowly. The wall is seen from as far away, but needs a quick camera.
    const landing = !away && z.distance > 20 * upright
    view.highUp = onTitle || landing
    const pace = landing ? 1.7 : 3
    z.height = MathUtils.damp(z.height, height * fit, pace, dt)
    z.distance = MathUtils.damp(z.distance, distance * fit, pace, dt)
    const fog = scene.fog as Fog
    fog.near = 60 + z.distance * 1.5
    fog.far = 150 + z.distance * 3

    const f = focus
    // Stays near the middle of the wall, which is at 0, so that both edges are in view.
    const across = away === 'wall' ? 0.4 : 1
    // Behind the closed curtain, jump there.
    if (phase === 'travelling' && f.distanceTo(playerPosition) > 60) {
      f.set(playerPosition.x * across, playerPosition.y + (away === 'wall' ? 4.4 : 1), playerPosition.z - 0.8)
      Object.assign(z, { height: height * fit, distance: distance * fit })
    }
    // Frame both people in a conversation.
    const partner = talk ? npcPositions.get(talk.npcId)! : playerPosition
    // In a tennis match, keep the other side of the court in view.
    let targetX = (across * (playerPosition.x + (match.side ? court.x : partner.x))) / 2
    if (wholeCourt) {
      // Stay on the net, unless the player wanders off the end of the court.
      const fromNet = playerPosition.x - court.x
      targetX = playerPosition.x - MathUtils.clamp(fromNet, -4.6, 4.6)
    }
    // Aim lower while talking so that the dialogue box does not cover them.
    // The same for treasures and fainting on a phone on its side, where the message fills half the screen.
    const showing = phase === 'opening' || phase === 'banner' || phase === 'fainted'
    const lower = talk ? 2.6 : showing && size.height < 500 ? 2.2 : 0
    const targetZ = (playerPosition.z + partner.z) / 2 + lower
    const follow = onTitle || landing ? 2.4 : 6
    f.x = MathUtils.damp(f.x, onTitle ? worldCentre.x : targetX, follow, dt)
    // Climbers want to see what is above them.
    f.y = MathUtils.damp(f.y, playerPosition.y + (away === 'wall' ? 4.4 : 1), follow, dt)
    f.z = MathUtils.damp(f.z, onTitle ? worldCentre.z : targetZ - 0.8, follow, dt)

    camera.position.set(f.x, f.y + z.height, f.z + z.distance)
    camera.lookAt(f)
  })
  return null
}
