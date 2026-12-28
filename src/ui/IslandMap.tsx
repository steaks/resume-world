import { useEffect, useRef } from 'react'
import { bugs } from '../data/bugs'
import { islands } from '../data/islands'
import { landmarks } from '../data/landmarks'
import { combat } from '../game/combat'
import { ducklings } from '../game/flock'
import {
  BRIDGE_HALF_WIDTH,
  bridges,
  bugPositions,
  chestDistance,
  inland,
  nearestIsland,
  pathDistance,
  playerPosition,
  rocks,
  trees,
} from '../game/world'
import { useGame } from '../store'

const MARGIN = 6
/** Pixels per world unit in the pre-painted terrain. */
const DETAIL = 6
/** How far the minimap sees around the player. */
const MINIMAP_RANGE = 24

// The part of the world that has islands in it. North is up.
const west = Math.min(...islands.map((i) => i.x - i.radius)) - MARGIN
const east = Math.max(...islands.map((i) => i.x + i.radius)) + MARGIN
const north = Math.min(...islands.map((i) => i.z - i.radius)) - MARGIN
const south = Math.max(...islands.map((i) => i.z + i.radius)) + MARGIN
const SEA = '#68c4de'

type RGB = [number, number, number]
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB
const seaColor = rgb(SEA)
const grassColors = new Map(islands.map((i) => [i, rgb(i.grass[0])]))

let terrain: HTMLCanvasElement | undefined

/** Paints the islands from the same functions that shape the 3D ground. Done once, then reused. */
function getTerrain() {
  if (terrain) return terrain
  terrain = document.createElement('canvas')
  const width = (terrain.width = (east - west) * DETAIL)
  const height = (terrain.height = (south - north) * DETAIL)
  const ctx = terrain.getContext('2d')!
  const image = ctx.createImageData(width, height)
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const x = west + (px + 0.5) / DETAIL
      const z = north + (py + 0.5) / DETAIL
      const d = inland(x, z)
      let color = seaColor
      if (d > 3.2) {
        const path = pathDistance(x, z) < 1 || chestDistance(x, z) < 2.1
        color = path ? [232, 200, 140] : grassColors.get(nearestIsland(x, z))!
      } else if (d > 0) color = [243, 220, 156]
      else if (d > -1) color = [255, 255, 255]
      const i = (py * width + px) * 4
      image.data[i] = color[0]
      image.data[i + 1] = color[1]
      image.data[i + 2] = color[2]
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  ctx.scale(DETAIL, DETAIL)
  ctx.translate(-west, -north)
  ctx.strokeStyle = '#a86c3b'
  ctx.lineWidth = BRIDGE_HALF_WIDTH * 2
  for (const b of bridges) {
    ctx.beginPath()
    ctx.moveTo(b.x, b.z)
    ctx.lineTo(b.x + b.ux * b.length, b.z + b.uz * b.length)
    ctx.stroke()
  }
  const dot = (x: number, z: number, r: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, z, r, 0, Math.PI * 2)
    ctx.fill()
  }
  rocks.forEach((r) => dot(r.x, r.z, 0.5, '#9aa5b1'))
  trees.forEach((t) => dot(t.x, t.z, 1, nearestIsland(t.x, t.z).leaves[0]))
  return terrain
}

/** The minimap follows the player; the full map shows everything, with names. */
export function IslandMap({ full = false }: { full?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  // On a small screen the full map is wider than its frame. Start with the player in the middle.
  useEffect(() => {
    const map = canvas.current!.parentElement!
    const frame = map.parentElement!
    if (full) frame.scrollLeft = ((playerPosition.x - west) / (east - west)) * map.offsetWidth - frame.clientWidth / 2
  }, [full])

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    let frame = 0
    const draw = () => {
      frame = requestAnimationFrame(draw)
      const ratio = Math.min(window.devicePixelRatio, 2)
      const width = Math.round(el.clientWidth * ratio)
      const height = Math.round(el.clientHeight * ratio)
      if (el.width !== width || el.height !== height) {
        el.width = width
        el.height = height
      }
      const left = full ? west : playerPosition.x - MINIMAP_RANGE
      const top = full ? north : playerPosition.z - MINIMAP_RANGE
      const scale = width / (full ? east - west : MINIMAP_RANGE * 2)

      ctx.fillStyle = SEA
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(
        getTerrain(),
        (west - left) * scale,
        (north - top) * scale,
        (east - west) * scale,
        (south - north) * scale,
      )

      /** Runs `paint` centred on a world position, in units of CSS pixels. */
      const mark = (x: number, z: number, paint: () => void) => {
        ctx.save()
        ctx.translate((x - left) * scale, (z - top) * scale)
        ctx.scale(ratio, ratio)
        ctx.beginPath()
        paint()
        ctx.restore()
      }
      const { squashed, collected, ducklingsWanted } = useGame.getState()
      for (const l of landmarks) {
        const opened = collected.includes(l.id)
        mark(...l.position, () => {
          ctx.fillStyle = opened ? '#ffffff' : '#ffd23f'
          ctx.strokeStyle = '#6b4226'
          ctx.lineWidth = 2
          if (opened) ctx.arc(0, 0, 5.5, 0, Math.PI * 2)
          else {
            ctx.rotate(Math.PI / 4)
            ctx.rect(-5, -5, 10, 10)
          }
          ctx.fill()
          ctx.stroke()
        })
      }
      for (const { id } of bugs) {
        if (squashed.includes(id)) continue
        const { x, z } = bugPositions.get(id)!
        mark(x, z, () => {
          ctx.fillStyle = '#e0392b'
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 1.2
          ctx.arc(0, 0, 3.4, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        })
      }
      for (const { x, z, mode } of ducklings) {
        if (!ducklingsWanted || mode !== 'lost') continue
        mark(x, z, () => {
          ctx.fillStyle = '#ffd23f'
          ctx.strokeStyle = '#6b4226'
          ctx.lineWidth = 1.5
          ctx.arc(0, 0, 3.4, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        })
      }
      // The player: an arrow pointing the way they face.
      mark(playerPosition.x, playerPosition.z, () => {
        ctx.rotate(Math.PI - combat.heading)
        ctx.moveTo(0, -10)
        ctx.lineTo(7, 8)
        ctx.lineTo(0, 4)
        ctx.lineTo(-7, 8)
        ctx.closePath()
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 4
        ctx.stroke()
        ctx.fillStyle = '#1c56c4'
        ctx.fill()
      })
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [full])

  const spot = (x: number, z: number) => ({
    left: `${((x - west) / (east - west)) * 100}%`,
    top: `${((z - north) / (south - north)) * 100}%`,
  })

  return (
    <div
      className={full ? 'map full' : 'map'}
      style={full ? { aspectRatio: (east - west) / (south - north) } : undefined}
    >
      <canvas ref={canvas} />
      {full &&
        islands.map((i) => (
          <strong key={i.id} style={spot(i.x, i.z - i.radius - 2.5)}>
            {i.name}
          </strong>
        ))}
      {full &&
        landmarks.map((l) => (
          <span key={l.id} className={l.labelAbove ? 'above' : undefined} style={spot(...l.position)}>
            {l.name}
          </span>
        ))}
    </div>
  )
}
