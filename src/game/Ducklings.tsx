import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { play, playAt } from '../audio'
import { landmarks } from '../data/landmarks'
import { useGame } from '../store'
import { dampAngle } from './angles'
import { Duck } from './characters'
import { BANK, ducklingInReach, ducklings, lap, pondDistance, stepDucklings } from './flock'
import { Bubble } from './Npcs'
import { burst } from './party'
import { floorHeight, npcPositions, playerPosition } from './world'

const [pondX, pondZ] = landmarks.find((l) => l.id === 'codeducky')!.position

/** The big duck in the pond. Her words are with everyone else's, in npcs.ts. Centred on the pond. */
export function MotherDuck() {
  const root = useRef<Group>(null)
  const model = useRef<Group>(null)
  const position = npcPositions.get('mother')!
  const met = useGame((s) => s.met.includes('mother'))
  useFrame(({ clock }, frameDt) => {
    const dt = Math.min(frameDt, 0.05)
    const { nearbyNpc, setNearbyNpc, talk } = useGame.getState()
    if (pondDistance() < BANK) {
      if (!nearbyNpc) setNearbyNpc('mother')
    } else if (nearbyNpc === 'mother') setNearbyNpc(null)

    const x = Math.cos(lap.angle) * 1.3
    const z = Math.sin(lap.angle) * 1.3
    position.set(pondX + x, 0, pondZ + z)
    root.current!.position.set(x, 0.12 + Math.sin(clock.elapsedTime * 2.1) * 0.04, z)
    const talking = talk?.npcId === 'mother'
    const facing = talking ? Math.atan2(playerPosition.x - position.x, playerPosition.z - position.z) : -lap.angle
    model.current!.rotation.y = dampAngle(model.current!.rotation.y, facing, 6, dt)
  })
  return (
    <group ref={root}>
      <group ref={model}>
        <Duck />
      </group>
      {!met && (
        <group position-y={2.6} scale={1.6}>
          <Bubble />
        </group>
      )}
    </group>
  )
}

/** Three lost ducklings, to be carried home one at a time. */
export function Ducklings() {
  const wanted = useGame((s) => s.ducklingsWanted)
  const models = useRef<(Group | null)[]>([])
  const untilCheep = useRef(1)
  useFrame(({ clock }, frameDt) => {
    const dt = Math.min(frameDt, 0.05)
    const { phase, ducklingHome, setNearbyDuckling } = useGame.getState()
    if (phase !== 'talking') {
      const event = stepDucklings(phase === 'playing' || phase === 'title' ? dt : 0, clock.elapsedTime)
      if (event === 'jumped') play('peep', 1)
      if (event === 'splash') {
        const count = ducklings.filter((d) => d.mode === 'home').length
        play('splash')
        ducklingHome(count)
        if (count === ducklings.length) {
          play('quack')
          play('cheer')
          burst(pondX, floorHeight(pondX, pondZ) + 1.5, pondZ)
        }
      }
    }
    if (!wanted) return
    setNearbyDuckling(ducklingInReach())
    untilCheep.current -= dt
    if (phase === 'playing' && untilCheep.current < 0) {
      untilCheep.current = 1.4 + Math.random() * 1.2
      for (const d of ducklings) if (d.mode === 'lost') playAt('cheep', d.x, d.z)
    }
    ducklings.forEach((d, i) => {
      const model = models.current[i]
      if (!model) return
      model.position.set(d.x, floorHeight(d.x, d.z) + d.lift, d.z)
      model.rotation.y = d.heading
    })
  })
  if (!wanted) return null
  return ducklings.map((_, i) => (
    <group key={i} ref={(model) => void (models.current[i] = model)} scale={0.27}>
      <Duck />
    </group>
  ))
}
