import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'

interface SignProps {
  text: string
  width: number
  height: number
  /** Width of the painting. The border is a fixed number of these. */
  pixels?: number
}

const font = (size: number) => `700 ${size}px "Fredoka Variable", sans-serif`
/** Height of the letters, as a share of the board. */
const LETTERS = 0.62

/** Text painted on a board of this shape. */
function useSignTexture({ text, width, height, pixels = 512 }: SignProps) {
  const { canvas, texture } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = pixels
    canvas.height = Math.round((pixels * height) / width)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return { canvas, texture }
  }, [width, height, pixels])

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
      ctx.font = font(h * LETTERS)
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

/** How wide a board of this height must be for its words, with the same margin whatever they say. */
export function useFittedWidth(text: string, height: number) {
  const [width, setWidth] = useState(3)
  useEffect(() => {
    let live = true
    const measure = () => {
      if (!live) return
      const ctx = document.createElement('canvas').getContext('2d')!
      ctx.font = font(100)
      setWidth((ctx.measureText(text).width / 100) * LETTERS * height + height * 0.7)
    }
    measure()
    document.fonts.load(font(40)).then(measure, () => {})
    return () => {
      live = false
    }
  }, [text, height])
  return width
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
