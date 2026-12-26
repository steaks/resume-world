import * as THREE from 'three'

const labels = new Map<string, THREE.Texture>()

/** White outlined text for sprites. The texture is 512 x 80. */
export function labelTexture(text: string) {
  let texture = labels.get(text)
  if (!texture) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 80
    const ctx = canvas.getContext('2d')!
    const font = (size: number) => `700 ${size}px "Fredoka Variable", sans-serif`
    // Measured at full size first: long names shrink to fit, leaving room for the outline.
    ctx.font = font(46)
    ctx.font = font(Math.min(46, Math.floor((46 * (canvas.width - 20)) / ctx.measureText(text).width)))
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 14
    ctx.strokeStyle = '#6b4226'
    ctx.strokeText(text, 256, 42)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(text, 256, 42)
    texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    labels.set(text, texture)
  }
  return texture
}
