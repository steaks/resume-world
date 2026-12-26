/** Where every sound goes. Takes any audio context, so that it can also be rendered offline. */
export function createMixer(ctx: BaseAudioContext) {
  const master = ctx.createGain()
  // Stops busy moments from distorting.
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.ratio.value = 8
  limiter.attack.value = 0.004
  master.connect(limiter).connect(ctx.destination)

  const bus = (level: number, to: AudioNode) => {
    const gain = ctx.createGain()
    gain.gain.value = level
    gain.connect(to)
    return gain
  }

  const effects = bus(0.8, master)
  const ambience = bus(0.5, master)
  // Music passes through a filter, which closes a little while the player is reading.
  const muffle = ctx.createBiquadFilter()
  muffle.type = 'lowpass'
  muffle.frequency.value = 9000
  const musicLevel = bus(0.42, master)
  muffle.connect(musicLevel)
  const music = bus(1, muffle)
  /** Joins in while bugs are about. */
  const drums = bus(0, muffle)

  // A short echo gives the music some air.
  const echo = ctx.createDelay(1)
  echo.delayTime.value = 0.28
  const feedback = bus(0.3, echo)
  const wet = bus(0.22, muffle)
  music.connect(echo)
  echo.connect(feedback)
  echo.connect(wet)

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1

  return { ctx, master, effects, ambience, music, drums, muffle, musicLevel, noise }
}

export type Mixer = ReturnType<typeof createMixer>

interface Tone {
  at: number
  /** Hz, and optionally where it slides to. */
  from: number
  to?: number
  seconds: number
  level: number
  type?: OscillatorType
  attack?: number
  /** Vibrato depth in Hz. */
  wobble?: number
}

/** One note that fades out by itself. */
export function tone(
  { ctx }: Mixer,
  out: AudioNode,
  { at, from, to, seconds, level, type = 'sine', attack = 0.005, wobble }: Tone,
) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + seconds)
  if (wobble) {
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = 9
    depth.gain.value = wobble
    lfo.connect(depth).connect(osc.frequency)
    lfo.start(at)
    lfo.stop(at + seconds)
  }
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + seconds + 0.02)
}

interface Hiss {
  at: number
  seconds: number
  level: number
  /** Filter frequency in Hz, and optionally where it slides to. */
  from: number
  to?: number
  filter?: BiquadFilterType
  q?: number
  attack?: number
}

/** A burst of filtered noise: swishes, steps, splashes and drums. */
export function hiss(
  { ctx, noise }: Mixer,
  out: AudioNode,
  { at, seconds, level, from, to, filter = 'bandpass', q = 1, attack = 0.004 }: Hiss,
) {
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  const shape = ctx.createBiquadFilter()
  shape.type = filter
  shape.Q.value = q
  shape.frequency.setValueAtTime(from, at)
  if (to) shape.frequency.exponentialRampToValueAtTime(to, at + seconds)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  source.connect(shape).connect(gain).connect(out)
  source.start(at, Math.random())
  source.stop(at + seconds + 0.02)
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** "F#4" -> 369.99 */
export function pitch(name: string) {
  const [, letter, sign, octave] = name.match(/^([A-G])([#b]?)(\d)$/)!
  const semitones = STEPS[letter] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + Number(octave) * 12
  return 440 * 2 ** ((semitones - 57) / 12)
}
