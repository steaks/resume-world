/** The latest burst. Confetti.tsx throws a new handful whenever `count` goes up. */
export const latest = { x: 0, y: 0, z: 0, count: 0 }

export function burst(x: number, y: number, z: number) {
  Object.assign(latest, { x, y, z, count: latest.count + 1 })
}
