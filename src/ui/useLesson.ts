import { useEffect, useState } from 'react'
import { bugPositions, playerPosition } from '../game/world'
import { moveAxis } from '../game/input'
import { useGame } from '../store'

/** What the touch controls are teaching right now. */
export type Lesson = 'walk' | 'run' | 'attack' | null

/** How close a bug comes before the attack button is introduced. Well before the bug itself takes notice. */
const BUG_NEAR = 11
/** Seconds of walking before running is suggested, and before giving up on that. */
const SUGGEST_RUN = 2.5
const DROP_RUN = 9
const CHECK_SECONDS = 0.15

/** Seconds spent walking. Kept here so that opening a chest does not start the lesson again. */
let walked = 0

function bugIsNear() {
  const { squashed } = useGame.getState()
  for (const [id, { x, z }] of bugPositions) {
    if (!squashed.includes(id) && Math.hypot(x - playerPosition.x, z - playerPosition.z) < BUG_NEAR) return true
  }
  return false
}

/** One thing at a time, each when it is first useful, and each over as soon as the player does it. */
export function useLesson() {
  const [lesson, setLesson] = useState<Lesson>(null)
  useEffect(() => {
    const check = () => {
      const { hasWalked, hasRun, hasAttacked, armed } = useGame.getState()
      const axis = moveAxis()
      if (axis.x || axis.z) {
        walked += CHECK_SECONDS
        if (!hasWalked) useGame.setState({ hasWalked: true })
      }
      const near = !hasAttacked && bugIsNear()
      if (near && hasWalked && !armed) useGame.setState({ armed: true })
      if (!hasWalked) setLesson('walk')
      else if (near) setLesson('attack')
      else if (!hasRun && walked > SUGGEST_RUN && walked < DROP_RUN) setLesson('run')
      else setLesson(null)
    }
    check()
    const timer = setInterval(check, CHECK_SECONDS * 1000)
    return () => clearInterval(timer)
  }, [])
  return lesson
}
