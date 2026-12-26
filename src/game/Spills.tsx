import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../store'
import { puddles, puddleSize } from './puddles'
import { floorHeight, playerPosition } from './world'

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

/** The colours of the goo. The bug in bugBodies.tsx matches. */
const colors = Object.entries({
  OUTLINE: '#2a0a02',
  DEEP: '#5a1503',
  SHALLOW: '#a32c04',
  EDGE: '#ffb21f',
  BUBBLE: '#ff7a1a',
  SHINE: '#fff0c2',
  BURNING: '#fff2a0',
}).map(([name, hex]) => `const vec3 ${name} = vec3(${new THREE.Color(hex).toArray().map((n) => n.toFixed(4))});`)

const fragmentShader = /* glsl */ `
  ${colors.join('\n  ')}
  uniform float seed;
  uniform float size;
  uniform float time;
  uniform float rim;
  uniform float heat;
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
    vec3 hot = mix(EDGE, BURNING, heat);
    if (rim > 0.5) {
      gl_FragColor = vec4(OUTLINE, 1.0);
    } else {
      // Glows at the edge, and further in while it burns someone.
      float pulse = 0.5 + 0.5 * sin(time * 3.0 + seed * 6.28);
      float glow = 0.14 + 0.04 * pulse + heat * (0.14 + 0.1 * sin(time * 16.0));
      vec3 color = mix(SHALLOW, DEEP, smoothstep(0.2, 0.7, d));
      color = mix(color, hot, step(d, glow));
      // Bubbles swell up, burst, and start again somewhere else.
      for (int i = 0; i < 6; i++) {
        float n = float(i) * 5.0 + 30.0;
        float clock = time * (0.5 + 0.4 * random(n)) + random(n + 1.0);
        float beat = fract(clock);
        float turn = floor(clock) * 0.37;
        float angle = random(n + 2.0 + turn) * 6.28;
        vec2 q = p - vec2(cos(angle), sin(angle)) * 0.62 * sqrt(random(n + 3.0 + turn));
        float r = (0.09 + 0.09 * random(n + 4.0 + turn)) * smoothstep(0.0, 0.7, beat);
        float away = length(q);
        if (beat < 0.8) {
          color = mix(color, OUTLINE, step(away, r + 0.025) * step(0.05, beat));
          color = mix(color, BUBBLE, step(away, r));
          color = mix(color, SHINE, step(length(q + r * vec2(0.35, 0.4)), r * 0.28));
        } else {
          color = mix(color, hot, step(abs(away - r - (beat - 0.8) * 0.5), 0.02));
        }
      }
      gl_FragColor = vec4(color, 1.0);
    }
    #include <colorspace_fragment>
  }
`

export function Puddles() {
  return puddles.map((puddle, i) => <Puddle key={i} puddle={puddle} />)
}

/**
 * Drawn twice: every puddle's dark rim, then every puddle's goo. Where puddles overlap, the goo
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
            uniforms: {
              seed: { value: 0 },
              size: { value: 0 },
              time: { value: 0 },
              rim: { value: rim },
              heat: { value: 0 },
            },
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
    const burning = Math.hypot(playerPosition.x - puddle.x, playerPosition.z - puddle.z) < size
    for (const { uniforms } of materials) {
      uniforms.heat.value = THREE.MathUtils.damp(uniforms.heat.value, burning ? 1 : 0, 10, dt)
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
