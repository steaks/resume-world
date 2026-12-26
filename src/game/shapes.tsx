import { toon } from './toon'

type Vec3 = [number, number, number]

interface ShapeProps {
  at?: Vec3
  rotate?: Vec3
  color: string
}

export function Box({ at, rotate, color, size }: ShapeProps & { size: Vec3 }) {
  return (
    <mesh material={toon(color)} position={at} rotation={rotate} castShadow receiveShadow>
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
    <mesh material={toon(color)} position={at} rotation={rotate} castShadow receiveShadow>
      <cylinderGeometry args={[top, r, h, sides]} />
    </mesh>
  )
}

export function Ball({ at, color, r, scale }: ShapeProps & { r: number; scale?: Vec3 }) {
  return (
    <mesh material={toon(color)} position={at} scale={scale} castShadow receiveShadow>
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
    <mesh material={toon(color)} position={at} rotation={rotate} castShadow>
      <torusGeometry args={[r, tube, 8, 24]} />
    </mesh>
  )
}
