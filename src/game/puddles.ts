const LIFETIME = 8
const SHRINK_SECONDS = 1.5

/** What Memory Leaks leave behind. Slots are reused, oldest first. */
export const puddles = Array.from({ length: 48 }, () => ({ x: 0, z: 0, r: 0, age: LIFETIME, seed: 0 }))
let next = 0

/** Spills about here, about this big. No two are alike: `seed` also decides the outline. */
export function dropPuddle(x: number, z: number, r: number) {
  const spread = () => (Math.random() - 0.5) * 0.7 * r
  Object.assign(puddles[next], {
    x: x + spread(),
    z: z + spread(),
    r: r * (0.75 + Math.random() * 0.5),
    age: 0,
    seed: Math.random(),
  })
  next = (next + 1) % puddles.length
}

/** Puddles spread quickly, then dry up. */
export const puddleSize = ({ r, age }: (typeof puddles)[number]) =>
  r * Math.min(1, age * 4) * Math.min(1, Math.max(0, (LIFETIME - age) / SHRINK_SECONDS))

export const inPuddle = (x: number, z: number) =>
  puddles.some((p) => p.age < LIFETIME && Math.hypot(x - p.x, z - p.z) < puddleSize(p))
