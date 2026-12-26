import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

interface SignProps {
  text: string
  width: number
  height: number
}

/** Text painted on a board of this shape. */
function useSignTexture({ text, width, height }: SignProps) {
  const { canvas, texture } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.round((512 * height) / width)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return { canvas, texture }
  }, [width, height])

  useEffect(() => {
    let live = true
    const draw = () => {
      if (!live) return
      const ctx = canvas.getContext('2d')!
      const { width: w, height: h } = canvas
      ctx.fillStyle = '#fff4d6'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = '#6b4226'
      ctx.lineWidth = 14
      ctx.strokeRect(7, 7, w - 14, h - 14)
      ctx.fillStyle = '#4a2c17'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `700 ${h * 0.62}px "Fredoka Variable", sans-serif`
      ctx.fillText(text, w / 2, h * 0.54, w - 60)
      texture.needsUpdate = true
    }
    draw()
    document.fonts.load('700 40px "Fredoka Variable"').then(draw, () => {})
    return () => {
      live = false
    }
  }, [canvas, texture, text])

  return texture
}

/** A flat board with text painted on it. */
export function Sign(props: SignProps) {
  const texture = useSignTexture(props)
  return (
    <mesh>
      <planeGeometry args={[props.width, props.height]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  )
}
