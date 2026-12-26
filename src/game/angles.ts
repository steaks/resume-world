import { MathUtils } from 'three'

/** Smoothly turns `from` towards `to` the short way round. */
export function dampAngle(from: number, to: number, lambda: number, dt: number) {
  const delta = MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI
  return MathUtils.damp(from, from + delta, lambda, dt)
}
