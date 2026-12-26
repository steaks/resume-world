import { useEffect, useLayoutEffect } from 'react'
import { Scene } from './game/Scene'
import { startAudio } from './audio'
import { listenForInput } from './game/input'
import { useGame } from './store'
import { HUD } from './ui/HUD'

export function App() {
  const touch = useGame((s) => s.touch)
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('touch', touch)
  }, [touch])
  useEffect(listenForInput, [])
  useEffect(startAudio, [])
  return (
    <>
      <Scene />
      <HUD />
    </>
  )
}
