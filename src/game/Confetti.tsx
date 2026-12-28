import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { latest } from './party'
import { toon } from './toon'

const PIECES = 70
const SECONDS = 2.6
const colors = ['#ffd23f', '#e0392b', '#35b6e6', '#2b9c5e', '#ff7f9f', '#ffffff'].map((c) => new THREE.Color(c))

/** Thrown when a game is won. */
export function Confetti() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const thrown = useRef({ count: 0, time: SECONDS })
  const pieces = useMemo(
    () => Array.from({ length: PIECES }, () => ({ velocity: new THREE.Vector3(), spin: 0, painted: false })),
    [],
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useFrame((_, frameDt) => {
    const m = mesh.current!
    const t = thrown.current
    if (t.count !== latest.count) {
      t.count = latest.count
      t.time = 0
      pieces.forEach((p, i) => {
        const angle = Math.random() * Math.PI * 2
        const out = 1 + Math.random() * 3.5
        p.velocity.set(Math.cos(angle) * out, 5 + Math.random() * 5, Math.sin(angle) * out)
        p.spin = (Math.random() - 0.5) * 16
        m.setColorAt(i, colors[i % colors.length])
      })
      m.instanceColor!.needsUpdate = true
    }
    m.visible = t.time < SECONDS
    if (!m.visible) return
    t.time += Math.min(frameDt, 0.05)
    // Flies up fast, then flutters down.
    const slowed = (1 - Math.exp(-1.6 * t.time)) / 1.6
    pieces.forEach(({ velocity: v, spin }, i) => {
      dummy.position.set(latest.x + v.x * slowed, latest.y + v.y * slowed - 0.9 * t.time ** 2, latest.z + v.z * slowed)
      dummy.rotation.set(spin * t.time, spin * 0.7 * t.time, i)
      dummy.scale.setScalar(Math.min(1, (SECONDS - t.time) * 2))
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, PIECES]}
      material={toon('#ffffff')}
      visible={false}
      frustumCulled={false}
    >
      <boxGeometry args={[0.18, 0.02, 0.12]} />
    </instancedMesh>
  )
}
