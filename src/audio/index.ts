import { npcs } from '../data/npcs'
import { inland, nearestIsland, playerPosition } from '../game/world'
import { useGame, type Phase } from '../store'
import { createMixer, type Mixer } from './mixer'
import { playStep, STEPS_PER_BAR, stepSeconds, tunes } from './music'
import { makeSound, type SoundName } from './sounds'

/** How far ahead notes are scheduled, so that a slow frame never causes a gap. */
const LOOKAHEAD = 0.35
/** Bugs further away than this are silent. */
const EARSHOT = 12

let mixer: Mixer | null = null
let context: AudioContext | null = null
let waves: GainNode | null = null
let danger = 0
let step = 0
let nextStep = 0
let tune = tunes.career
let nextBird = 0
/** Pending while the browser starts the audio up, which takes a moment. */
let waking: Promise<void> | null = null
/** Seconds a sound may wait for that. Any later and it would no longer make sense. */
const PATIENCE = 1

export function play(name: SoundName, size?: number) {
  if (mixer && context?.state === 'running') makeSound(mixer, name, context.currentTime, size)
  else if (waking) {
    const asked = performance.now()
    void waking.then(() => {
      if (performance.now() - asked < PATIENCE * 1000) play(name, size)
    })
  }
}

/** Plays something that is happening at a spot in the world, quieter with distance. */
export function playAt(name: SoundName, x: number, z: number) {
  const near = 1 - Math.hypot(x - playerPosition.x, z - playerPosition.z) / EARSHOT
  if (near > 0) play(name, near)
}

/** Call while a bug is after the player. Brings the drums in for a moment. */
export function raiseDanger() {
  if (context) danger = context.currentTime + 1.2
}

/** Browsers only allow sound after a click or a key press, so this runs on the first one. */
function wake() {
  if (!useGame.getState().sound) return
  if (!context) {
    context = new AudioContext()
    mixer = createMixer(context)
    waves = startWaves(mixer)
    nextStep = context.currentTime + 0.6
    nextBird = context.currentTime + 6
  }
  if (document.hidden || context.state === 'running') return
  const started = context.resume().then(
    () => {
      if (waking === started) waking = null
    },
    // The page is going away.
    () => {},
  )
  waking = started
}

/** The sea: noise that swells and fades. Its loudness follows the distance to the shore. */
function startWaves(m: Mixer) {
  const { ctx } = m
  const source = ctx.createBufferSource()
  source.buffer = m.noise
  source.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 650
  const swell = ctx.createGain()
  swell.gain.value = 0.6
  const lfo = ctx.createOscillator()
  const depth = ctx.createGain()
  lfo.frequency.value = 0.13
  depth.gain.value = 0.35
  lfo.connect(depth).connect(swell.gain)
  const level = ctx.createGain()
  level.gain.value = 0
  source.connect(filter).connect(swell).connect(level).connect(m.ambience)
  source.start()
  lfo.start()
  return level
}

function tick() {
  if (!mixer || !context || context.state !== 'running') return
  const now = context.currentTime
  const { phase } = useGame.getState()
  const playing = phase !== 'title'

  // After a pause, carry on from here instead of rushing through what was missed.
  if (nextStep < now) nextStep = now + 0.05
  while (playing && nextStep < now + LOOKAHEAD) {
    // Change tune only at the start of a bar.
    if (step % STEPS_PER_BAR === 0) {
      const here = tunes[nearestIsland(playerPosition.x, playerPosition.z).id] ?? tunes.career
      if (here !== tune) {
        tune = here
        step = 0
      }
    }
    playStep(mixer, tune, step, nextStep)
    nextStep += stepSeconds(tune)
    step++
  }

  const glide = (param: AudioParam, value: number, seconds: number) => param.setTargetAtTime(value, now, seconds)
  const reading = ['panel', 'map', 'treasures', 'controls', 'talking'].includes(phase)
  // Fanfares get the stage to themselves.
  const hushed = phase === 'opening' || phase === 'banner' || phase === 'fainted' || phase === 'finale'
  glide(mixer.musicLevel.gain, hushed ? 0.1 : reading ? 0.26 : 0.42, 0.25)
  glide(mixer.muffle.frequency, reading ? 1400 : 9000, 0.2)
  glide(mixer.drums.gain, phase === 'playing' && now < danger ? 0.8 : 0, now < danger ? 0.15 : 0.7)

  const { x, z } = playerPosition
  const shore = Math.max(0, 1 - Math.max(0, inland(x, z)) / 11)
  glide(waves!.gain, playing ? 0.12 + shore * 0.55 : 0, 0.4)
  if (now > nextBird) {
    nextBird = now + 5 + Math.random() * 9
    if (phase === 'playing' && shore < 0.8) makeSound(mixer, 'bird', now, 1, mixer.ambience)
  }
}

const entering: Partial<Record<Phase, SoundName>> = {
  opening: 'chest',
  banner: 'treasure',
  fainted: 'faint',
  map: 'open',
  travelling: 'whoosh',
  treasures: 'open',
  finale: 'finale',
}

/** Everyone keeps the same voice each time you meet them. */
function speak(id: string) {
  const { look } = npcs.find((n) => n.id === id)!
  if (look.kind === 'duck') play('quack')
  else if (look.kind === 'lion') play('roar')
  else play('talk', ([...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 11) / 10)
}

/** Starts listening. Most sounds follow from changes in the game's state. */
export function startAudio() {
  const timer = setInterval(tick, 80)
  const unsubscribe = useGame.subscribe((s, before) => {
    if (s.sound !== before.sound) {
      if (s.sound) wake()
      else {
        waking = null
        void context?.suspend()
      }
    }
    if (s.phase !== before.phase) {
      const name = entering[s.phase]
      if (before.phase === 'title') play('start')
      else if (name) play(name)
      else if (s.phase === 'playing' && before.phase !== 'talking' && before.phase !== 'travelling') play('close')
    }
    if (s.talk && s.talk !== before.talk) speak(s.talk.npcId)
    if (s.hearts < before.hearts && s.phase !== 'fainted') play('hurt')
    if (s.hearts > before.hearts && s.phase === 'playing' && before.phase === 'playing') play('heart')
    if (s.squashed.length > before.squashed.length) play('squashed')
  })
  const onVisibility = () => {
    if (document.hidden) void context?.suspend()
    else if (context) wake()
  }
  // Capture, so that sound is ready before the game reacts to the same press.
  window.addEventListener('pointerdown', wake, true)
  // On a touch screen, sound may only start once the finger lifts.
  window.addEventListener('pointerup', wake, true)
  window.addEventListener('touchend', wake, true)
  window.addEventListener('keydown', wake, true)
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    clearInterval(timer)
    unsubscribe()
    window.removeEventListener('pointerdown', wake, true)
    window.removeEventListener('pointerup', wake, true)
    window.removeEventListener('touchend', wake, true)
    window.removeEventListener('keydown', wake, true)
    document.removeEventListener('visibilitychange', onVisibility)
    void context?.close()
    context = mixer = waves = waking = null
  }
}
