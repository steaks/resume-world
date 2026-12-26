import { useMemo, useRef, useState } from 'react'
import { createPortal, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../store'
import { items } from './items'

const SIZE = 160
const SPACING = 10
const entries = Object.entries(items)

/** Photographs every treasure model once at startup, for the collection screen. */
export function Thumbnails() {
  const [done, setDone] = useState(false)
  const started = useRef(false)
  const studio = useMemo(() => new THREE.Scene(), [])

  useFrame(({ gl }) => {
    if (started.current) return
    started.current = true
    const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 })
    const camera = new THREE.OrthographicCamera(-0.88, 0.88, 0.88, -0.88, 0.1, 10)
    const clearColor = gl.getClearColor(new THREE.Color())
    const clearAlpha = gl.getClearAlpha()
    gl.setClearColor('#000000', 0)
    const thumbnails: Record<string, string> = {}
    entries.forEach(([id], i) => {
      camera.position.set(i * SPACING, -0.05, 5)
      gl.setRenderTarget(target)
      gl.clear()
      gl.render(studio, camera)
      thumbnails[id] = toImage(gl, target)
    })
    gl.setRenderTarget(null)
    gl.setClearColor(clearColor, clearAlpha)
    target.dispose()
    useGame.setState({ thumbnails })
    setDone(true)
  })

  if (done) return null
  return createPortal(
    <>
      <hemisphereLight args={['#ffffff', '#d8d0c0', 1.6]} />
      <directionalLight position={[-3, 5, 6]} intensity={2} />
      {entries.map(([id, Item], i) => (
        <group key={id} position-x={i * SPACING}>
          <Item />
        </group>
      ))}
    </>,
    studio,
  )
}

function toImage(gl: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget) {
  const pixels = new Uint8Array(SIZE * SIZE * 4)
  gl.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(SIZE, SIZE)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // Render targets are upside down, linear and premultiplied; images are none of those.
      const from = ((SIZE - 1 - y) * SIZE + x) * 4
      const to = (y * SIZE + x) * 4
      const alpha = pixels[from + 3] / 255
      for (let c = 0; c < 3; c++) {
        const linear = alpha ? Math.min(1, pixels[from + c] / 255 / alpha) : 0
        image.data[to + c] = 255 * (linear < 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055)
      }
      image.data[to + 3] = pixels[from + 3]
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas.toDataURL()
}
