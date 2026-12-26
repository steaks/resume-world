import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../store'
import { puddles, puddleSize } from './puddles'
import { floorHeight } from './world'

/** The mesh reaches past the puddle itself to leave room for bulges and stray drops. */
const REACH = 1.7
const RINGS = 7
const SPOKES = 28

/** A round patch. Its corners are laid on the ground each time a puddle is dropped. */
function createPatch() {
  const spots: number[] = [0, 0]
  const index: number[] = []
  for (let ring = 1; ring <= RINGS; ring++) {
    for (let spoke = 0; spoke < SPOKES; spoke++) {
      const angle = (spoke / SPOKES) * Math.PI * 2
      const r = (ring / RINGS) * REACH
      spots.push(Math.cos(angle) * r, Math.sin(angle) * r)
      const outer = 1 + (ring - 1) * SPOKES + spoke
      const outerNext = 1 + (ring - 1) * SPOKES + ((spoke + 1) % SPOKES)
      if (ring === 1) index.push(0, outerNext, outer)
      else index.push(outer - SPOKES, outerNext, outer, outer - SPOKES, outerNext - SPOKES, outerNext)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('spot', new THREE.Float32BufferAttribute(spots, 2))
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((spots.length / 2) * 3), 3))
  geometry.setIndex(index)
  return geometry
}

const vertexShader = /* glsl */ `
  attribute vec2 spot;
  varying vec2 vSpot;
  void main() {
    vSpot = spot;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float seed;
  uniform float size;
  uniform float time;
  uniform float rim;
  varying vec2 vSpot;

  float random(float n) { return fract(sin(n * 91.7 + seed * 437.3) * 4375.85); }

  /** Distance in from the edge: a lopsided blob, with a few drops splashed around it. */
  float inside(vec2 p) {
    float a = atan(p.y, p.x);
    float edge = 0.95
      + 0.16 * sin(2.0 * a + random(1.0) * 6.28)
      + 0.10 * sin(3.0 * a + random(2.0) * 6.28)
      + 0.06 * sin(5.0 * a + random(3.0) * 6.28);
    float d = edge - length(p);
    for (int i = 0; i < 4; i++) {
      float n = float(i) * 3.0 + 4.0;
      float angle = random(n) * 6.28;
      float r = 0.07 + 0.13 * random(n + 1.0);
      vec2 drop = vec2(cos(angle), sin(angle)) * (1.1 + 0.3 * random(n + 2.0));
      d = max(d, r - length(p - drop));
    }
    return d;
  }

  void main() {
    // Shrinks towards the middle as it dries.
    vec2 p = vSpot / max(size, 0.001);
    float d = inside(p);
    if (d < (rim > 0.5 ? 0.0 : 0.075)) discard;
    if (rim > 0.5) {
      gl_FragColor = vec4(0.09, 0.42, 0.40, 1.0);
    } else {
      vec3 color = mix(vec3(0.24, 0.72, 0.68), vec3(0.15, 0.58, 0.57), smoothstep(0.15, 0.75, d));
      // Rings from a drip landing now and then.
      float beat = fract(time * 0.45 + random(20.0));
      vec2 drip = (vec2(random(21.0), random(22.0)) - 0.5) * 0.6;
      float ripple = step(abs(length(p - drip) - beat * 0.75), 0.022) * (1.0 - beat);
      color = mix(color, vec3(0.75, 0.96, 0.93), ripple * 0.8);
      // The sky, caught along the far edge and in one little spot.
      float shine = step(0.13, d) * step(d, 0.21) * step(0.35, dot(normalize(p), normalize(vec2(-0.6, -0.8))) - 0.45);
      shine = max(shine, step(length((p - vec2(0.3, 0.28)) * vec2(1.0, 1.7)), 0.1));
      color = mix(color, vec3(1.0), shine * 0.8);
      gl_FragColor = vec4(color, 1.0);
    }
    #include <colorspace_fragment>
  }
`

export function Puddles() {
  return puddles.map((puddle, i) => <Puddle key={i} puddle={puddle} />)
}

/**
 * Drawn twice: every puddle's dark rim, then every puddle's water. Where puddles overlap, the water
 * covers the rims, so they run together into one.
 */
function Puddle({ puddle }: { puddle: (typeof puddles)[number] }) {
  const group = useRef<THREE.Group>(null)
  const laid = useRef(0)
  const geometry = useMemo(createPatch, [])
  const materials = useMemo(
    () =>
      [1, 0].map(
        (rim) =>
          new THREE.ShaderMaterial({
            uniforms: { seed: { value: 0 }, size: { value: 0 }, time: { value: 0 }, rim: { value: rim } },
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
          }),
      ),
    [],
  )

  useFrame(({ clock }, dt) => {
    if (useGame.getState().phase === 'playing') puddle.age += Math.min(dt, 0.05)
    const size = puddleSize(puddle)
    group.current!.visible = size > 0
    if (size === 0) return
    if (laid.current !== puddle.seed) {
      laid.current = puddle.seed
      const { position, spot } = geometry.attributes
      for (let i = 0; i < position.count; i++) {
        const x = puddle.x + spot.getX(i) * puddle.r
        const z = puddle.z + spot.getY(i) * puddle.r
        position.setXYZ(i, x, floorHeight(x, z) + 0.05, z)
      }
      position.needsUpdate = true
      geometry.computeBoundingSphere()
    }
    for (const { uniforms } of materials) {
      uniforms.seed.value = puddle.seed
      uniforms.size.value = size / puddle.r
      uniforms.time.value = clock.elapsedTime
    }
  })

  return (
    <group ref={group} visible={false}>
      {materials.map((material, pass) => (
        <mesh key={pass} geometry={geometry} material={material} renderOrder={pass - 2} />
      ))}
    </group>
  )
}
