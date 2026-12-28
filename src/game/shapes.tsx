import { toon } from './toon'

type Vec3 = [number, number, number]

interface ShapeProps {
  at?: Vec3
  rotate?: Vec3
  color: string
}

/** Parts smaller than this cast no shadow of their own: it would be lost in the shadow of what they are attached to. */
const SMALLEST_SHADOW = 0.3
const casts = (...lengths: number[]) => Math.max(...lengths) >= SMALLEST_SHADOW

export function Box({ at, rotate, color, size }: ShapeProps & { size: Vec3 }) {
  return (
    <mesh material={toon(color)} position={at} rotation={rotate} castShadow={casts(...size)} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  )
}

/** A cylinder, or a cone / tapered post when `top` differs from `r`. */
export function Post({
  at,
  rotate,
  color,
  r,
  h,
  top = r,
  sides = 12,
}: ShapeProps & { r: number; h: number; top?: number; sides?: number }) {
  return (
    <mesh material={toon(color)} position={at} rotation={rotate} castShadow={casts(h, r * 2, top * 2)} receiveShadow>
      <cylinderGeometry args={[top, r, h, sides]} />
    </mesh>
  )
}

export function Ball({ at, color, r, scale }: ShapeProps & { r: number; scale?: Vec3 }) {
  return (
    <mesh
      material={toon(color)}
      position={at}
      scale={scale}
      castShadow={casts(r * 2 * Math.max(...(scale ?? [1])))}
      receiveShadow
    >
      <sphereGeometry args={[r, 20, 14]} />
    </mesh>
  )
}

/** A half sphere, flat side down. */
export function Dome({ at, color, r }: ShapeProps & { r: number }) {
  return (
    <mesh material={toon(color)} position={at} castShadow receiveShadow>
      <sphereGeometry args={[r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  )
}

export function Ring({ at, rotate, color, r, tube }: ShapeProps & { r: number; tube: number }) {
  return (
    <mesh material={toon(color)} position={at} rotation={rotate} castShadow={casts(r * 2)}>
      <torusGeometry args={[r, tube, 8, 24]} />
    </mesh>
  )
}

/** A chunk of rock with flat sides. Each `turn` shows a different side of it. */
export function Stone({ at, color, size, turn = 0 }: { at: Vec3; color: string; size: Vec3; turn?: number }) {
  return (
    <group position={at} scale={size}>
      <mesh material={toon(color)} rotation={[turn * 1.3, turn * 2.1, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1]} />
      </mesh>
    </group>
  )
}
