import { useEffect, useState } from 'react'
import { hunters } from '../game/combat'
import { bugPositions, playerPosition } from '../game/world'
import { moveAxis } from '../game/input'
import { useGame } from '../store'

/** What the player is being taught right now, by TouchControls.tsx or KeyLessons.tsx. */
export type Lesson = 'walk' | 'run' | 'attack' | null

/** How close a bug comes before attacking is introduced on a phone. Well before the bug itself takes notice. */
const BUG_NEAR = 11
/** Seconds of peaceful walking before running is suggested, and before giving up on that. */
const SUGGEST_RUN = 2.5
const DROP_RUN = 9
const CHECK_SECONDS = 0.15

/** Seconds spent walking with no bug after the player. Kept here so that opening a chest does not start the lesson again. */
let walked = 0

const always = () => true

/** Until the first swing, whenever there is a bug about. */
function bugIsNear() {
  const { squashed, hasAttacked } = useGame.getState()
  if (hasAttacked) return false
  for (const [id, { x, z }] of bugPositions) {
    if (!squashed.includes(id) && Math.hypot(x - playerPosition.x, z - playerPosition.z) < BUG_NEAR) return true
  }
  return false
}

/**
 * One thing at a time, each when it is first useful. Walking and running are over as soon as the player does them.
 * Nothing starts until `ready`, and `timeToAttack` says when to teach attacking.
 */
export function useLesson(ready = always, timeToAttack = bugIsNear) {
  const [lesson, setLesson] = useState<Lesson>(null)
  useEffect(() => {
    const check = () => {
      const { hasWalked, hasRun } = useGame.getState()
      const fighting = hunters.size > 0
      const axis = moveAxis()
      if (axis.x || axis.z) {
        if (!fighting) walked += CHECK_SECONDS
        if (!hasWalked) useGame.setState({ hasWalked: true })
      }
      if (!ready()) setLesson(null)
      else if (!hasWalked) setLesson('walk')
      else if (timeToAttack()) setLesson('attack')
      else if (!hasRun && !fighting && walked > SUGGEST_RUN && walked < DROP_RUN) setLesson('run')
      else setLesson(null)
    }
    check()
    const timer = setInterval(check, CHECK_SECONDS * 1000)
    return () => clearInterval(timer)
  }, [ready, timeToAttack])
  return lesson
}
