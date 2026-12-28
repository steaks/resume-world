import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Box } from './shapes'

const DIGITS = 5
const WHEEL = { width: 0.4, height: 0.62 }
const PIXELS = 64

/** The digits 0 to 9, one above the other, as they are printed around a wheel. */
function paintWheel() {
  const canvas = document.createElement('canvas')
  canvas.width = PIXELS
  const step = Math.round((PIXELS * WHEEL.height) / WHEEL.width)
  canvas.height = step * 10
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.y = 0.1
  const draw = () => {
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#26303c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `700 ${step * 0.78}px "Fredoka Variable", sans-serif`
    for (let i = 0; i < 10; i++) ctx.fillText(String(i), PIXELS / 2, step * (i + 0.54))
    texture.needsUpdate = true
  }
  return { texture, draw }
}

const wheels = Array.from({ length: DIGITS }, (_, i) => ({
  /** What one step of this wheel is worth. */
  worth: 10 ** (DIGITS - 1 - i),
  x: (i - (DIGITS - 1) / 2) * WHEEL.width,
}))
const WIDTH = DIGITS * WHEEL.width

/** Counts up from zero, at `pace` miles a second. */
export function Odometer({ pace }: { pace: number }) {
  const miles = useRef(0)
  const painted = useMemo(() => wheels.map(paintWheel), [])

  useEffect(() => {
    let live = true
    const draw = () => live && painted.forEach((wheel) => wheel.draw())
    draw()
    // Again once the font has arrived.
    document.fonts.load('700 40px "Fredoka Variable"').then(draw, () => {})
    return () => {
      live = false
    }
  }, [painted])

  useFrame((_, dt) => {
    miles.current += Math.min(dt, 0.05) * pace
    wheels.forEach(({ worth }, i) => {
      // Each wheel turns only while the one to its right goes from 9 back to 0.
      const turned = miles.current / worth
      const digit = Math.floor(turned)
      const rolling = Math.max(0, (turned - digit - 1) * worth + 1)
      painted[i].texture.offset.y = 0.9 - ((digit + rolling) % 10) / 10
    })
  })

  return (
    <group>
      <Box color="#d9dee4" size={[WIDTH + 0.24, WHEEL.height + 0.24, 0.16]} />
      <Box color="#26303c" at={[0, 0, 0.05]} size={[WIDTH + 0.08, WHEEL.height + 0.08, 0.1]} />
      {wheels.map(({ x }, i) => (
        <mesh key={i} position={[x, 0, 0.11]}>
          <planeGeometry args={[WHEEL.width, WHEEL.height]} />
          <meshBasicMaterial map={painted[i].texture} />
        </mesh>
      ))}
    </group>
  )
}
