import { BufferGeometry, Color, Float32BufferAttribute, MathUtils } from 'three'

/** Always the same number from 0 to 1 for the same pair. */
function chance(a: number, b: number) {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** Layers of stone, from the bottom up, over and over. Close in colour, so that the holds stand out. */
const layers = ['#8d7c73', '#97867b', '#84746c', '#92827a', '#9b8a7e', '#887870'].map((c) => new Color(c))
const ROW = 0.85

/** From behind the left edge, round the front, to behind the right edge. The sides bulge, and the middle is for climbing. */
const outline: { x: number; z: number; rough: number }[] = [
  { x: -7, z: -3.4, rough: 0.3 },
  { x: -7.5, z: -1.6, rough: 0.55 },
  { x: -7.3, z: -0.1, rough: 0.5 },
  { x: -6.6, z: 0.6, rough: 0.45 },
  { x: -5.9, z: 0.1, rough: 0.25 },
  ...[-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].map((x) => ({ x, z: -0.2, rough: 0.2 })),
  { x: 5.9, z: 0.1, rough: 0.25 },
  { x: 6.6, z: 0.6, rough: 0.45 },
  { x: 7.3, z: -0.1, rough: 0.5 },
  { x: 7.5, z: -1.6, rough: 0.55 },
  { x: 7, z: -3.4, rough: 0.3 },
]

/** A rough, many-sided cliff in layers. Its front stays behind z = 0.05 where the holds are, and
 * the hole is cut into the top. */
export function cliffFace(top: number, hole: { x: number; halfW: number; back: number; bottom: number }) {
  const rows = Math.ceil((top + 1) / ROW)
  const point = (i: number, j: number) => {
    const { x, z, rough } = outline[i]
    // Whole layers stick out or sit back, and each corner is a little off its place.
    const layer = (chance(Math.floor(j / 2), 7) - 0.5) * rough
    // The top edge stays hidden inside the turf.
    const y = j === rows ? top - 0.12 : -1 + j * ROW + (chance(i, j + 50) - 0.5) * 0.5
    const middle = Math.abs(x) < 5.5
    const depth = z + layer + (chance(i, j) - 0.5) * rough * 1.6
    if (y > hole.bottom && Math.abs(x - hole.x) < hole.halfW) return [x, y, hole.back - 0.1]
    return [x + (chance(i + 30, j) - 0.5) * 0.55, y, middle ? Math.min(0.05, depth) : depth]
  }
  const positions: number[] = []
  const colors: number[] = []
  const color = new Color()
  const face = (i: number, j: number, ...corners: number[][]) => {
    positions.push(...corners.flat())
    // Layers slope a little, and no two faces are quite the same.
    const layer = Math.floor((j + i * 0.12) / 2)
    color.copy(layers[MathUtils.euclideanModulo(layer, layers.length)])
    color.multiplyScalar(0.94 + chance(positions.length, i) * 0.12)
    for (let k = 0; k < 3; k++) colors.push(color.r, color.g, color.b)
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < outline.length - 1; i++) {
      const a = point(i, j)
      const b = point(i + 1, j)
      const c = point(i + 1, j + 1)
      const d = point(i, j + 1)
      if (chance(i, j + 90) < 0.5) {
        face(i, j, a, b, c)
        face(i, j, a, c, d)
      } else {
        face(i, j, a, b, d)
        face(i, j, b, c, d)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  // No corners are shared, so every face is flat.
  geometry.computeVertexNormals()
  return geometry
}
