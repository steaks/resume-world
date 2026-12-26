import { useGame, type Phase } from '../store'

const held = new Set<string>()
/** The on-screen thumbstick. Its length is 1 at full walking speed. */
const stick = { x: 0, z: 0, run: false }
let jumpQueued = false
let swingQueued = false

const MOVES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space']

/** Phases that show a dialog which may need scrolling. */
const SCROLLING: Phase[] = ['panel', 'finale', 'map', 'treasures']

const down = (...codes: string[]) => (codes.some((c) => held.has(c)) ? 1 : 0)

export function setStick(x: number, z: number, run: boolean) {
  Object.assign(stick, { x, z, run })
}
export const queueSwing = () => (swingQueued = true)

/** Direction on the ground plane: x is right, z is towards the camera. Up to 1 long. */
export function moveAxis() {
  if (stick.x || stick.z) return { x: stick.x, z: stick.z }
  const x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
  const z = down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp')
  const length = Math.hypot(x, z) || 1
  return { x: x / length, z: z / length }
}

export const isRunning = () => stick.run || down('ShiftLeft', 'ShiftRight') === 1

export function takeJump() {
  const queued = jumpQueued
  jumpQueued = false
  return queued
}

export function takeSwing() {
  const queued = swingQueued
  swingQueued = false
  return queued
}

/** Follows whichever the player used last, for tablets with a keyboard and laptops with a touch screen. */
function setTouch(touch: boolean) {
  if (useGame.getState().touch !== touch) useGame.setState({ touch })
}

export function listenForInput() {
  const onKeyDown = (e: KeyboardEvent) => {
    // Macs do not say when a key is let go while Cmd is down, so assume that they all were.
    if (e.key === 'Meta') held.clear()
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const { phase, interact, close, toggleMap, toggleTreasures, toggleSound, start } = useGame.getState()

    // Let a focused link or button handle its own activation keys.
    const onControl = e.target instanceof Element && e.target.closest('a, button')
    if (onControl && (e.code === 'Enter' || e.code === 'Space')) return

    // Arrows and space scroll the dialogs, but must not scroll the page during play.
    if (!SCROLLING.includes(phase) && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault()

    held.add(e.code)
    if (MOVES.includes(e.code)) setTouch(false)
    if (e.repeat) return
    if (phase === 'title' && MOVES.includes(e.code)) start()
    else if (e.code === 'KeyE' || e.code === 'Enter') interact()
    else if (e.code === 'KeyM') toggleMap()
    else if (e.code === 'KeyT') toggleTreasures()
    else if (e.code === 'KeyN') toggleSound()
    else if (e.code === 'Escape') close()
    else if (e.code === 'Space' && phase === 'playing') jumpQueued = true
    else if (e.code === 'KeyF' && phase === 'playing') queueSwing()
  }
  const onKeyUp = (e: KeyboardEvent) => (e.key === 'Meta' ? held.clear() : held.delete(e.code))
  const release = () => held.clear()
  const onPointerDown = (e: PointerEvent) => e.pointerType === 'touch' && setTouch(true)

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', release)
  window.addEventListener('pointerdown', onPointerDown, true)
  return () => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', release)
    window.removeEventListener('pointerdown', onPointerDown, true)
  }
}
