import { DataTexture, MeshToonMaterial, NearestFilter, RedFormat } from 'three'

/** Three hard light bands give the cel-shaded look. */
export const toonRamp = new DataTexture(new Uint8Array([120, 195, 255]), 3, 1, RedFormat)
toonRamp.minFilter = toonRamp.magFilter = NearestFilter
toonRamp.needsUpdate = true

const cache = new Map<string, MeshToonMaterial>()

export function toon(color: string) {
  let material = cache.get(color)
  if (!material) {
    material = new MeshToonMaterial({ color, gradientMap: toonRamp })
    cache.set(color, material)
  }
  return material
}
