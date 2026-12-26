import { hunters } from '../game/combat'
import { view } from '../game/view'
import { useGame } from '../store'
import { useLesson } from './useLesson'

const landed = () => !view.highUp
/** While a bug is after the player, until they have squashed their first. */
const hunted = () => hunters.size > 0 && useGame.getState().squashed.length === 0

/** How far to turn an up arrow for each key, in the order the stylesheet places them: up, left, down, right. */
const ARROWS = [0, -90, 180, 90]

/** Teaches the keys around the player, who is always in the middle of the screen. */
export function KeyLessons({ hidden }: { hidden: boolean }) {
  const lesson = useLesson(landed, hunted)
  if (hidden || !lesson) return null
  return (
    <div key={lesson} className={`keys ${lesson}`} role="status">
      {lesson === 'walk' && (
        <>
          {ARROWS.map((turn) => (
            <kbd key={turn}>
              <svg viewBox="0 0 24 24" style={{ rotate: `${turn}deg` }} aria-hidden="true">
                <path d="M12 20V5M5 11.5 12 4.5l7 7" />
              </svg>
            </kbd>
          ))}
          <p>
            Arrows or
            <span>
              <kbd>W</kbd>
              <kbd>A</kbd>
              <kbd>S</kbd>
              <kbd>D</kbd>
            </span>
            to walk
          </p>
        </>
      )}
      {lesson === 'run' && (
        <p>
          Hold <kbd className="press">Shift</kbd> to run
        </p>
      )}
      {lesson === 'attack' && (
        <p>
          <kbd className="press">F</kbd> Attack!
        </p>
      )}
    </div>
  )
}
