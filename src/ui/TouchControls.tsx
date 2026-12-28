import { useEffect, useRef } from 'react'
import { queueSwing, setStick } from '../game/input'
import { useGame } from '../store'
import { useLesson } from './useLesson'

/** How far the ball travels, in pixels. */
const REACH = 44
/** Wobbles smaller than this do not count. */
const DEAD_ZONE = 8
/** Pushing past this runs. */
const RUN_AT = 42
const SLOWEST = 0.4

/** A thumbstick for the left thumb, and a button to attack for the right. */
export function TouchControls() {
  // Climbing has its own lesson, and only needs the stick.
  const climbing = useGame((s) => s.away === 'wall')
  const inMatch = useGame((s) => s.inMatch)
  const taught = useLesson()
  const lesson = climbing ? null : taught
  const layer = useRef<HTMLDivElement>(null)
  const stick = useRef<HTMLDivElement>(null)
  const ball = useRef<HTMLElement>(null)
  const shaft = useRef<HTMLElement>(null)
  /** The finger on the stick. */
  const thumb = useRef<number | null>(null)

  useEffect(() => {
    // Without this, a drag from the edge goes back a page, and a long press selects or magnifies.
    const claim = (e: TouchEvent) => e.preventDefault()
    const el = layer.current!
    el.addEventListener('touchstart', claim, { passive: false })
    return () => {
      el.removeEventListener('touchstart', claim)
      setStick(0, 0, false)
    }
  }, [])

  /** Leans the ball over, with the shaft reaching from the middle of the dish. */
  const tilt = (dx: number, dy: number) => {
    const distance = Math.hypot(dx, dy)
    const travel = Math.min(1, REACH / (distance || 1))
    ball.current!.style.translate = `${dx * travel}px ${dy * travel}px`
    shaft.current!.style.width = `${distance * travel}px`
    shaft.current!.style.rotate = `${Math.atan2(dy, dx)}rad`
  }

  // Data attributes, because React replaces the class whenever the lesson changes.
  const press = (e: React.PointerEvent) => {
    if (thumb.current !== null) return
    e.currentTarget.setPointerCapture(e.pointerId)
    thumb.current = e.pointerId
    stick.current!.dataset.held = ''
    drag(e)
  }

  const drag = (e: React.PointerEvent) => {
    if (thumb.current !== e.pointerId) return
    const { left, top, width, height } = stick.current!.getBoundingClientRect()
    const dx = e.clientX - left - width / 2
    const dy = e.clientY - top - height / 2
    const distance = Math.hypot(dx, dy) || 1
    const running = distance > RUN_AT
    const push = distance < DEAD_ZONE ? 0 : Math.max(SLOWEST, Math.min(1, distance / RUN_AT))
    setStick((dx / distance) * push, (dy / distance) * push, running)
    tilt(dx, dy)
    stick.current!.toggleAttribute('data-running', running)
  }

  const release = (e: React.PointerEvent) => {
    if (thumb.current !== e.pointerId) return
    thumb.current = null
    setStick(0, 0, false)
    tilt(0, 0)
    delete stick.current!.dataset.held
    delete stick.current!.dataset.running
  }

  const lift = (e: React.PointerEvent<HTMLElement>) => {
    delete e.currentTarget.dataset.pressed
  }

  return (
    <div ref={layer} className="controls">
      <div
        ref={stick}
        className={`stick ${lesson === 'walk' || lesson === 'run' ? `teach-${lesson}` : ''}`}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <svg viewBox="0 0 124 124" aria-hidden="true">
          <path d="m54 17 8-8 8 8M54 107l8 8 8-8M17 54l-8 8 8 8M107 54l8 8-8 8" />
        </svg>
        <i ref={shaft} className="shaft" />
        <i ref={ball} className="ball">
          {lesson === 'walk' && <Thumb />}
        </i>
      </div>
      {(lesson === 'walk' || lesson === 'run') && (
        <p key={lesson} className="lesson left" role="status">
          {lesson === 'walk' ? 'Left thumb to walk' : 'Push further to run'}
        </p>
      )}
      {lesson === 'attack' && (
        <p className="lesson right" role="status">
          Right thumb to attack
        </p>
      )}
      {/* Acts on press: a second finger never produces a click. */}

      <button
        style={{ display: climbing ? 'none' : undefined }}
        className={lesson === 'attack' ? 'attack teach' : 'attack'}
        aria-label={inMatch ? 'Swing' : 'Attack'}
        onPointerDown={(e) => {
          e.currentTarget.dataset.pressed = ''
          queueSwing()
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        {inMatch ? <RacketIcon /> : <SwordIcon />}
        {/* Rests here from the start, to show that this takes two hands. */}
        {(lesson === 'walk' || lesson === 'attack') && <Thumb />}
      </button>
    </div>
  )
}

function SwordIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path className="blade" d="M43 5 41 17 22 36 12 26 31 7z" />
      <path className="shine" d="M37 11 19 29" />
      <path className="grip" d="m14 34-7 7" />
      <path className="guard" d="m8 24 16 16" />
    </svg>
  )
}

/** Like the one in the player's hand. See Rally.tsx. */
function RacketIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <g transform="rotate(45 24 24) translate(2.4 2.4) scale(0.9)">
        <path className="handle" d="M24 33v16" />
        <ellipse className="strings" cx="24" cy="15" rx="12.5" ry="16" />
        <path className="strings" d="M18 3v24M24 0v30M30 3v24M13 9h22M12 15h24M13 21h22" />
        <ellipse className="rim" cx="24" cy="15" rx="12.5" ry="16" />
        <ellipse className="frame" cx="24" cy="15" rx="12.5" ry="16" />
      </g>
    </svg>
  )
}

/** A ghost of the thumb to use, reaching in from its corner of the screen. It is drawn upright, and turned in styles.css. */
function Thumb() {
  return (
    <svg className="thumb" viewBox="0 0 60 190" aria-hidden="true">
      <path d="M2 200 8 34a22 22 0 0 1 44 0l6 166" />
      <path d="M19 32a11 13 0 0 1 22 0v8a11 9 0 0 1-22 0z" />
    </svg>
  )
}
