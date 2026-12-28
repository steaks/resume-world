import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { islands, type Island } from '../data/islands'
import {
  BRIDGE_HALF_WIDTH,
  bridges,
  chestDistance,
  deckHeight,
  flowers,
  groundHeight,
  inland,
  nearestIsland,
  PATH_HALF_WIDTH,
  pathDistance,
  rocks,
  trees,
  tufts,
  type Prop,
} from './world'
import { useGame } from '../store'
import { seeThroughToon } from './seeThrough'
import { toon, toonRamp } from './toon'

const bark = seeThroughToon('#8a5a3b')
/** Everything that grows on each island, and its own leaf colours. */
const plants = new Map(
  islands.map((island) => {
    const here = (props: Prop[]) => props.filter((p) => nearestIsland(p.x, p.z) === island)
    return [
      island.id,
      {
        trees: here(trees),
        rocks: here(rocks),
        tufts: here(tufts),
        flowers: here(flowers),
        lower: seeThroughToon(island.leaves[0]),
        upper: seeThroughToon(island.leaves[1]),
      },
    ]
  }),
)

export function Sea() {
  return (
    <>
      {bridges.map((bridge) => (
        <Bridge key={bridge.x} {...bridge} />
      ))}
      <Water />
    </>
  )
}

/** One island's ground and plants. */
export function Land({ island }: { island: Island }) {
  const { trees, rocks, tufts, flowers, lower, upper } = plants.get(island.id)!
  return (
    <>
      <Ground island={island} />
      <Instances props={trees} y={0.6} material={bark}>
        <cylinderGeometry args={[0.16, 0.26, 1.4, 6]} />
      </Instances>
      <Instances props={trees} y={1.75} material={lower}>
        <coneGeometry args={[1.15, 1.7, 7]} />
      </Instances>
      <Instances props={trees} y={2.65} material={upper}>
        <coneGeometry args={[0.85, 1.5, 7]} />
      </Instances>
      <Instances props={rocks} y={0.2} material={toon('#9aa5b1')}>
        <dodecahedronGeometry args={[0.62]} />
      </Instances>
      <Instances props={tufts} y={0.12} material={toon('#4fae4a')} shadow={false}>
        <coneGeometry args={[0.09, 0.36, 3]} />
      </Instances>
      <Instances props={flowers} y={0.12} material={toon('#3f9a45')} shadow={false}>
        <cylinderGeometry args={[0.02, 0.02, 0.3, 4]} />
      </Instances>
      <Instances
        props={flowers}
        y={0.3}
        material={toon('#ffffff')}
        tints={['#ffd84d', '#ff7f9f', '#ffffff', '#b58cff']}
        shadow={false}
      >
        <icosahedronGeometry args={[0.1]} />
      </Instances>
    </>
  )
}

/** Every plank, rail and post is the same box, stretched, so that a bridge is drawn in one go. */
function Bridge({ x, z, ux, uz, length }: (typeof bridges)[number]) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const parts = useMemo(() => {
    const planks = Math.round(length / 0.5)
    const step = length / planks
    return Array.from({ length: planks }, (_, i) => {
      const along = (i + 0.5) * step
      const slope = Math.atan2(deckHeight(along + 0.1, length) - deckHeight(along - 0.1, length), 0.2)
      const plank = new THREE.Matrix4().makeRotationZ(slope).setPosition(along, deckHeight(along, length), 0)
      const part = (color: string, at: [number, number, number], size: [number, number, number]) => ({
        color: new THREE.Color(color),
        matrix: new THREE.Matrix4()
          .makeTranslation(...at)
          .premultiply(plank)
          .scale(new THREE.Vector3(...size)),
      })
      return [
        part(i % 2 ? '#b97a45' : '#a86c3b', [0, -0.08, 0], [step * 0.94, 0.14, BRIDGE_HALF_WIDTH * 2]),
        ...[-BRIDGE_HALF_WIDTH, BRIDGE_HALF_WIDTH].flatMap((side) => [
          part('#8a5a3b', [0, 0.55, side], [step * 1.04, 0.1, 0.12]),
          ...(i % 4 === 0 ? [part('#6b4226', [0, 0.1, side], [0.16, 1.2, 0.18])] : []),
        ]),
      ]
    }).flat()
  }, [length])
  useLayoutEffect(() => {
    const mesh = ref.current!
    parts.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [parts])
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, parts.length]}
      material={toon('#ffffff')}
      position={[x, 0, z]}
      rotation-y={Math.atan2(-uz, ux)}
      castShadow
      receiveShadow
    >
      <boxGeometry />
    </instancedMesh>
  )
}

function Ground({ island }: { island: Island }) {
  const geometry = useMemo(() => {
    const size = (island.radius + 8) * 2
    const segments = Math.round(size / 0.32)
    const plane = new THREE.PlaneGeometry(size, size, segments, segments)
      .rotateX(-Math.PI / 2)
      .translate(island.x, 0, island.z)
    const position = plane.attributes.position
    for (let i = 0; i < position.count; i++) {
      position.setY(i, groundHeight(position.getX(i), position.getZ(i)))
    }
    // Unshared vertices give every triangle one flat colour and normal. Skip the sea bed.
    const index = plane.index!.array
    const visible: number[] = []
    for (let i = 0; i < index.length; i += 3) {
      if (inland(position.getX(index[i]), position.getZ(index[i])) > -4) {
        visible.push(index[i], index[i + 1], index[i + 2])
      }
    }
    plane.setIndex(visible)
    const flat = plane.toNonIndexed()
    flat.computeVertexNormals()
    const p = flat.attributes.position
    const colors = new Float32Array(p.count * 3)
    const color = new THREE.Color()
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3
      const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3
      if (inland(x, z) < 3.2) color.set('#f3dc9c')
      else if (pathDistance(x, z) < PATH_HALF_WIDTH || chestDistance(x, z) < 2.1) color.set('#e2c083')
      else color.set(Math.sin(x * 0.7) + Math.cos(z * 0.6 + x * 0.3) > 0.4 ? island.grass[0] : island.grass[1])
      for (let j = 0; j < 3; j++) color.toArray(colors, (i + j) * 3)
    }
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return flat
  }, [island])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshToonMaterial vertexColors gradientMap={toonRamp} />
    </mesh>
  )
}

const waterVertex = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

/** Formats a number as a GLSL float. */
const f = (n: number) => n.toFixed(3)

// shore() must match inlandOf() in world.ts so that the foam hugs the shoreline.
const waterFragment = /* glsl */ `
  uniform float time;
  uniform float surf;
  varying vec2 vPos;
  float shore(vec2 p, vec2 centre, float radius, float twist) {
    vec2 q = p - centre;
    float a = atan(q.y, q.x);
    return radius + 1.6 * sin(3.0 * a + twist) + sin(5.0 * a + 2.0 * twist + 1.0) - length(q);
  }
  float inland(vec2 p) {
    float best = -1e6;
    ${islands
      .map((i) => `best = max(best, shore(p, vec2(${f(i.x)}, ${f(i.z)}), ${f(i.radius)}, ${f(i.twist)}));`)
      .join('\n    ')}
    return best;
  }
  void main() {
    float d = mix(99.0, -inland(vPos), surf);
    float wobble = 0.25 * sin(vPos.x * 1.3 + time) + 0.25 * sin(vPos.y * 1.7 - time * 0.8);
    vec3 color = mix(vec3(0.36, 0.84, 0.86), vec3(0.13, 0.56, 0.80), smoothstep(-1.0, 9.0, d));
    float reach = 0.35 * sin(time * 0.9);
    float foam = step(d + wobble, reach - 0.3);
    float ring = step(abs(d + wobble - 1.6 - reach), 0.13);
    float glint = step(0.986, sin(vPos.x * 0.9 + sin(vPos.y * 0.7 + time * 0.4)) * sin(vPos.y * 1.6 + time * 0.3));
    color = mix(color, vec3(1.0), max(foam * 0.85, max(ring * 0.6, glint * 0.45)));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

function Water() {
  const uniforms = useMemo(() => ({ time: { value: 0 }, surf: { value: 1 } }), [])
  const geometry = useMemo(() => new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), [])
  const material = useRef<THREE.ShaderMaterial>(null)
  useFrame((_, dt) => {
    if (!material.current) return
    material.current.uniforms.time.value += dt
    // From the highway or the wall, the shallows around the islands would show on the horizon.
    material.current.uniforms.surf.value = useGame.getState().away ? 0 : 1
  })
  return (
    <mesh geometry={geometry}>
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={waterVertex} fragmentShader={waterFragment} />
    </mesh>
  )
}

interface InstancesProps {
  props: Prop[]
  /** Height above the ground at scale 1. */
  y: number
  material: THREE.Material
  tints?: string[]
  shadow?: boolean
  children: React.ReactNode
}

function Instances({ props, y, material, tints, shadow = true, children }: InstancesProps) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    const dummy = new THREE.Object3D()
    props.forEach((p, i) => {
      dummy.position.set(p.x, groundHeight(p.x, p.z) + y * p.scale, p.z)
      dummy.rotation.y = p.spin
      dummy.scale.setScalar(p.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (tints) mesh.setColorAt(i, new THREE.Color(tints[i % tints.length]))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [props, y, tints])
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, props.length]}
      material={material}
      castShadow={shadow}
      receiveShadow
    >
      {children}
    </instancedMesh>
  )
}
