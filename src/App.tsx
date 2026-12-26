import { useEffect } from 'react'
import { Scene } from './game/Scene'
import { startAudio } from './audio'
import { listenForInput } from './game/input'
import { HUD } from './ui/HUD'

export function App() {
  useEffect(listenForInput, [])
  useEffect(startAudio, [])
  return (
    <>
      <Scene />
      <HUD />
    </>
  )
}
