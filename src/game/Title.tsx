import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, MathUtils, type Group, type Sprite } from 'three'
import type { Island } from '../data/islands'
import { useGame } from '../store'
import { aim } from './aim'
import { labelTexture } from './labels'
import { inland, nearestIsland } from './world'

const LIFT = 1
/** How far out to sea still counts as pointing at an island. Covers its name, too. */
const NEAR_MISS = 7

/** The title screen works like a menu: point at an island to choose it, and click to start there. */
export function IslandPicker() {
  const onTitle = useGame((s) => s.phase === 'title')
  const canvas = useThree((s) => s.gl.domElement)

  const point = (island: string | null) => {
    aim.island = island
    canvas.style.cursor = island ? 'pointer' : ''
  }
  useEffect(() => {
    if (!onTitle) point(null)
  }, [onTitle])

  if (!onTitle) return null
  const under = ({ x, z }: { x: number; z: number }) => (inland(x, z) > -NEAR_MISS ? nearestIsland(x, z).id : null)
  return (
    <mesh
      position-y={1}
      rotation-x={-Math.PI / 2}
      onPointerMove={(e) => point(under(e.point))}
      onPointerOut={() => point(null)}
      // Clicking the sea starts the game as well, so that no first click does nothing.
      onClick={(e) => useGame.getState().start(under(e.point) ?? undefined)}
    >
      <planeGeometry args={[1200, 1200]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

/** Holds everything on an island, and raises it out of the sea while it is pointed at. */
export function Lift({ island, children }: { island: Island; children: React.ReactNode }) {
  const group = useRef<Group>(null)
  useFrame((_, dt) => {
    const { position } = group.current!
    const goal = aim.island === island.id ? LIFT : 0
    position.y = Math.abs(position.y - goal) < 0.002 ? goal : MathUtils.damp(position.y, goal, 9, Math.min(dt, 0.05))
  })
  return <group ref={group}>{children}</group>
}

const PLAIN = new Color('#ffffff')
const CHOSEN = new Color('#ffd23f')

/** Floats over each island in the title shot, then fades as the camera flies down. */
export function IslandName({ island }: { island: Island }) {
  const sprite = useRef<Sprite>(null)
  useFrame((_, dt) => {
    if (!sprite.current) return
    const { material, scale } = sprite.current
    const chosen = aim.island === island.id
    const shown = useGame.getState().phase === 'title'
    material.opacity = MathUtils.damp(material.opacity, shown ? 1 : 0, 4, dt)
    material.color.copy(chosen ? CHOSEN : PLAIN)
    const size = MathUtils.damp(scale.y / 7.5, chosen ? 1.12 : 1, 12, dt)
    scale.set(48 * size, 7.5 * size, 1)
    sprite.current.visible = material.opacity > 0.01
  })
  return (
    <sprite
      ref={sprite}
      position={[island.x, 9, island.z - island.radius * 0.75]}
      scale={[48, 7.5, 1]}
      renderOrder={10}
    >
      <spriteMaterial map={labelTexture(island.name)} transparent depthTest={false} fog={false} />
    </sprite>
  )
}
