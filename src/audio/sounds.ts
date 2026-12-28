import { hiss, pitch, tone, type Mixer } from './mixer'

/** `size` is a sound's loudness from 0 to 1, or its pitch where noted. */
type Sound = (m: Mixer, out: AudioNode, at: number, size: number) => void

/** Notes one after another. */
const run = (
  m: Mixer,
  out: AudioNode,
  at: number,
  notes: string,
  gap: number,
  seconds: number,
  level: number,
  type: OscillatorType = 'triangle',
) => notes.split(' ').forEach((n, i) => tone(m, out, { at: at + i * gap, from: pitch(n), seconds, level, type }))

const vary = (amount: number) => 1 + (Math.random() - 0.5) * amount

const sounds = {
  // Moving about
  grass: (m, out, at) => hiss(m, out, { at, seconds: 0.07, level: 0.09, from: 1500 * vary(0.5), q: 0.8 }),
  path: (m, out, at) => {
    hiss(m, out, { at, seconds: 0.05, level: 0.09, from: 650 * vary(0.4) })
    tone(m, out, { at, from: 120 * vary(0.2), to: 70, seconds: 0.06, level: 0.1 })
  },
  wood: (m, out, at) => {
    tone(m, out, { at, from: 230 * vary(0.25), to: 150, seconds: 0.09, level: 0.16, type: 'triangle' })
    hiss(m, out, { at, seconds: 0.03, level: 0.06, from: 900 })
  },
  squelch: (m, out, at) => tone(m, out, { at, from: 180 * vary(0.3), to: 420, seconds: 0.11, level: 0.16 }),

  // Fighting
  swing: (m, out, at) =>
    hiss(m, out, { at, seconds: 0.17, level: 0.28, from: 700 * vary(0.2), to: 3200, q: 1.4, attack: 0.04 }),
  hit: (m, out, at) => {
    tone(m, out, { at, from: 320 * vary(0.1), to: 90, seconds: 0.13, level: 0.3, type: 'square' })
    hiss(m, out, { at, seconds: 0.08, level: 0.35, from: 1800, q: 0.7 })
  },
  clank: (m, out, at) => {
    for (const from of [1240, 1870, 2630])
      tone(m, out, { at, from: from * vary(0.03), seconds: 0.2, level: 0.07, type: 'square' })
  },
  squashed: (m, out, at) => {
    hiss(m, out, { at, seconds: 0.25, level: 0.3, from: 2400, to: 300, q: 0.7 })
    run(m, out, at + 0.05, 'G4 C5 E5 G5', 0.07, 0.3, 0.2)
  },
  hurt: (m, out, at) => {
    tone(m, out, { at, from: 420, to: 130, seconds: 0.28, level: 0.24, type: 'sawtooth' })
    tone(m, out, { at, from: 110, to: 50, seconds: 0.2, level: 0.4 })
  },
  notice: (m, out, at, size) => {
    tone(m, out, { at, from: 660, seconds: 0.09, level: 0.13 * size, type: 'square' })
    tone(m, out, { at: at + 0.09, from: 990, seconds: 0.16, level: 0.13 * size, type: 'square' })
  },
  vanish: (m, out, at, size) => tone(m, out, { at, from: 900, to: 180, seconds: 0.45, level: 0.16 * size, wobble: 40 }),
  appear: (m, out, at, size) =>
    tone(m, out, { at, from: 200, to: 760, seconds: 0.55, level: 0.2 * size, wobble: 40, attack: 0.1 }),
  buzz: (m, out, at, size) => {
    for (const from of [190, 197])
      tone(m, out, {
        at,
        from,
        to: from * 1.6,
        seconds: 0.5,
        level: 0.12 * size,
        type: 'sawtooth',
        attack: 0.06,
        wobble: 16,
      })
  },
  sting: (m, out, at, size) =>
    tone(m, out, { at, from: 430, to: 210, seconds: 0.42, level: 0.17 * size, type: 'sawtooth', wobble: 22 }),
  dodge: (m, out, at) =>
    tone(m, out, { at, from: 300, to: 620, seconds: 0.18, level: 0.13, type: 'sawtooth', wobble: 30 }),
  snap: (m, out, at, size) => {
    for (const t of [0, 0.13, 0.26]) hiss(m, out, { at: at + t, seconds: 0.04, level: 0.35 * size, from: 2600, q: 3 })
  },
  pounce: (m, out, at, size) =>
    tone(m, out, { at, from: 240, to: 620, seconds: 0.24, level: 0.2 * size, type: 'triangle' }),
  thud: (m, out, at, size) => tone(m, out, { at, from: 160, to: 48, seconds: 0.18, level: 0.45 * size }),
  gurgle: (m, out, at, size) => {
    for (const [i, from] of [140, 190, 120, 230].entries())
      tone(m, out, { at: at + i * 0.12, from, to: from * 1.7, seconds: 0.13, level: 0.22 * size })
  },
  splat: (m, out, at, size) => {
    hiss(m, out, { at, seconds: 0.2, level: 0.3 * size, from: 1100, to: 250, q: 0.8 })
    tone(m, out, { at, from: 300, to: 90, seconds: 0.16, level: 0.2 * size })
  },
  lunge: (m, out, at, size) =>
    hiss(m, out, { at, seconds: 0.35, level: 0.26 * size, from: 400, to: 1800, q: 1.5, attack: 0.08 }),

  // Games. The pitch of a hit and a peep rises with `size`.
  pock: (m, out, at, size) => {
    tone(m, out, { at, from: 420 + size * 420, to: 240 + size * 240, seconds: 0.09, level: 0.34, type: 'triangle' })
    hiss(m, out, { at, seconds: 0.03, level: 0.2, from: 1700 })
  },
  peep: (m, out, at, size) => {
    const from = 900 + size * 900
    tone(m, out, { at, from, to: from * 1.3, seconds: 0.09, level: 0.16, type: 'triangle' })
    tone(m, out, { at: at + 0.11, from: from * 1.25, to: from * 1.6, seconds: 0.12, level: 0.16, type: 'triangle' })
  },
  cheep: (m, out, at, size) => {
    for (const t of [0, 0.14])
      tone(m, out, { at: at + t, from: 1500 * vary(0.1), to: 2000, seconds: 0.08, level: 0.13 * size, type: 'triangle' })
  },
  splash: (m, out, at, size) => {
    hiss(m, out, { at, seconds: 0.3, level: 0.3 * size, from: 900, to: 2600, q: 0.7 })
    tone(m, out, { at, from: 260, to: 620, seconds: 0.14, level: 0.18 * size })
  },
  honk: (m, out, at) => {
    for (const from of [392, 494]) tone(m, out, { at, from, seconds: 0.32, level: 0.12, type: 'square' })
  },
  whoosh: (m, out, at) =>
    hiss(m, out, { at, seconds: 0.9, level: 0.24, from: 300, to: 2400, q: 1.2, attack: 0.35 }),
  cheer: (m, out, at) => {
    run(m, out, at, 'G4 C5 E5 G5 E5 G5 C6', 0.09, 0.35, 0.18, 'square')
    run(m, out, at, 'E4 G4 C5 E5 C5 E5 G5', 0.09, 0.35, 0.1)
  },

  // Finding things
  heart: (m, out, at) => run(m, out, at, 'E5 A5', 0.08, 0.25, 0.2),
  chest: (m, out, at) => {
    // A creak, then a rising shimmer that lands as the treasure appears.
    tone(m, out, { at, from: 95, to: 170, seconds: 0.4, level: 0.13, type: 'sawtooth', attack: 0.1, wobble: 12 })
    run(m, out, at + 0.35, 'C4 E4 G4 B4 D5 E5 G5 B5 D6', 0.11, 0.4, 0.11)
  },
  treasure: (m, out, at) => {
    run(m, out, at, 'G4 G4 G4 C5', 0.12, 0.3, 0.2, 'square')
    run(m, out, at, 'E4 E4 E4 G4', 0.12, 0.3, 0.12, 'square')
    for (const n of ['E5', 'G5', 'C6'])
      tone(m, out, { at: at + 0.48, from: pitch(n), seconds: 1.1, level: 0.13, type: 'triangle' })
  },
  stamp: (m, out, at) => {
    tone(m, out, { at, from: 170, to: 55, seconds: 0.14, level: 0.5 })
    hiss(m, out, { at, seconds: 0.05, level: 0.25, from: 1200 })
  },
  pencil: (m, out, at) => {
    for (let i = 0; i < 4; i++)
      hiss(m, out, {
        at: at + i * 0.09,
        seconds: 0.08,
        level: 0.1,
        from: (i % 2 ? 3600 : 2900) * vary(0.2),
        q: 2,
        attack: 0.02,
      })
  },
  finale: (m, out, at) => {
    run(m, out, at, 'C5 C5 C5 E5 D5 E5 F5 G5', 0.14, 0.35, 0.17, 'square')
    run(m, out, at, 'E4 E4 E4 G4 G4 G4 A4 B4', 0.14, 0.35, 0.1, 'square')
    for (const n of ['C4', 'E5', 'G5', 'C6', 'E6'])
      tone(m, out, { at: at + 1.18, from: pitch(n), seconds: 2.2, level: 0.12, type: 'triangle' })
  },
  faint: (m, out, at) => run(m, out, at, 'G4 F#4 F4 E4 C4', 0.18, 0.4, 0.18),

  // People. `size` is how high their voice is, from 0 to 1.
  talk: (m, out, at, size) => {
    const base = 170 + size * 260
    for (let i = 0; i < 6; i++) {
      const from = base * vary(0.45)
      tone(m, out, { at: at + i * 0.075, from, to: from * vary(0.3), seconds: 0.07, level: 0.12, type: 'triangle' })
    }
  },
  quack: (m, out, at) => {
    for (const t of [0, 0.17])
      tone(m, out, {
        at: at + t,
        from: 520 * vary(0.1),
        to: 290,
        seconds: 0.13,
        level: 0.14,
        type: 'sawtooth',
        attack: 0.015,
      })
  },
  roar: (m, out, at) =>
    tone(m, out, { at, from: 150, to: 85, seconds: 0.5, level: 0.24, type: 'sawtooth', attack: 0.08, wobble: 18 }),

  // Around the edges
  start: (m, out, at) => run(m, out, at, 'C5 E5 G5 C6', 0.09, 0.45, 0.17),
  open: (m, out, at) => run(m, out, at, 'E5 B5', 0.06, 0.14, 0.12),
  close: (m, out, at) => run(m, out, at, 'B5 E5', 0.06, 0.14, 0.1),
  bird: (m, out, at) => {
    const base = 2300 + Math.random() * 1400
    const chirps = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < chirps; i++)
      tone(m, out, { at: at + i * 0.13, from: base, to: base * 1.35, seconds: 0.09, level: 0.05, attack: 0.02 })
  },
} satisfies Record<string, Sound>

export type SoundName = keyof typeof sounds

export const makeSound = (m: Mixer, name: SoundName, at: number, size = 1, out: AudioNode = m.effects) =>
  (sounds[name] as Sound)(m, out, at, size)
