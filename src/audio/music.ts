import { hiss, pitch, tone, type Mixer } from './mixer'

interface Tune {
  /** Beats per minute. */
  tempo: number
  /** How late the off-beats fall, from 0 (straight) to about 0.3 (bouncy). */
  swing: number
  lead: OscillatorType
  /** One chord a bar, lowest note first. */
  chords: string[]
  /** One bar a line, one eighth note a column. "-" lets the last note ring. */
  melody: string[]
}

const Cm = { C: 'C3 E4 G4', G: 'G2 D4 G4', Am: 'A2 C4 E4', F: 'F2 C4 A4', Em: 'E3 B3 G4', Dm: 'D3 A3 F4' }
const Gm = { G: 'G2 B3 F#4', Em: 'E3 G3 D4', C: 'C3 G3 B4', D: 'D3 A3 F#4', Bm: 'B2 F#3 D4', Am: 'A2 E4 G4' }
const Fm = { F: 'F2 A3 C4', C: 'C3 G3 E4', Dm: 'D3 A3 F4', Bb: 'Bb2 F3 D4', Gm: 'G2 Bb3 D4' }

/** Original tunes, one for each island. Each is 16 bars: an A part, then a B part. */
export const tunes: Record<string, Tune> = {
  // Bright and marching along: off to work.
  career: {
    tempo: 108,
    swing: 0.08,
    lead: 'triangle',
    chords: [Cm.C, Cm.G, Cm.Am, Cm.F, Cm.C, Cm.G, Cm.F, Cm.G, Cm.Am, Cm.Em, Cm.F, Cm.C, Cm.Dm, Cm.G, Cm.C, Cm.G],
    melody: [
      'E5 - G5 - A5 G5 E5 -',
      'D5 - - D5 E5 D5 B4 -',
      'C5 - E5 - A5 G5 E5 -',
      'F5 E5 C5 - A4 - C5 -',
      'E5 - G5 - A5 G5 C6 -',
      'B5 - G5 - D5 E5 G5 -',
      'A5 G5 F5 E5 F5 - A5 -',
      'G5 - - - D5 - G4 -',
      'A4 C5 E5 - C5 E5 A5 -',
      'G5 - E5 - B4 - - -',
      'A4 C5 F5 - C5 F5 A5 -',
      'G5 - E5 - C5 - - -',
      'D5 F5 A5 - F5 - D5 -',
      'G5 - D5 - B4 D5 G5 -',
      'E5 - G5 - C6 - G5 -',
      'B5 A5 G5 - D5 - - -',
    ],
  },
  // Easygoing, but moving: a good night on a side project.
  opensource: {
    tempo: 114,
    swing: 0.2,
    lead: 'sine',
    chords: [Gm.G, Gm.Em, Gm.C, Gm.D, Gm.G, Gm.Em, Gm.C, Gm.D, Gm.C, Gm.D, Gm.Bm, Gm.Em, Gm.C, Gm.G, Gm.Am, Gm.D],
    melody: [
      'B4 - D5 - G5 - - -',
      'E5 - - D5 B4 - - -',
      'C5 - E5 - G5 - E5 -',
      'D5 - - - A4 - - -',
      'B4 - D5 - G5 - A5 -',
      'B5 - - G5 E5 - - -',
      'E5 - G5 - E5 - C5 -',
      'D5 - F#5 - A5 - - -',
      'G5 - E5 - C5 - E5 -',
      'F#5 - D5 - A4 - D5 -',
      'D5 - - F#5 - B5 - -',
      'G5 - - E5 - B4 - -',
      'C5 E5 G5 - E5 - - -',
      'D5 - B4 - G4 - - -',
      'A4 C5 E5 - A5 - - -',
      'F#5 - E5 - D5 - - -',
    ],
  },
  // Playful: school is out.
  education: {
    tempo: 122,
    swing: 0.24,
    lead: 'triangle',
    chords: [Fm.F, Fm.C, Fm.Dm, Fm.Bb, Fm.F, Fm.C, Fm.Bb, Fm.C, Fm.Bb, Fm.F, Fm.Gm, Fm.C, Fm.Bb, Fm.F, Fm.Gm, Fm.C],
    melody: [
      'F5 - A5 F5 C5 - F5 -',
      'E5 - G5 E5 C5 - - -',
      'D5 - F5 D5 A4 - D5 -',
      'D5 F5 Bb5 - F5 - - -',
      'A5 - C6 A5 F5 - A5 -',
      'G5 - E5 G5 C5 - - -',
      'Bb4 D5 F5 - D5 - Bb4 -',
      'C5 E5 G5 - C6 - - -',
      'D5 - - F5 - - Bb5 -',
      'A5 - F5 - C5 - - -',
      'G4 Bb4 D5 - G5 - D5 -',
      'E5 - C5 - G4 - - -',
      'F5 D5 Bb4 D5 F5 - - -',
      'C5 F5 A5 - C6 - - -',
      'Bb5 - G5 - D5 - G5 -',
      'E5 - G5 - C5 - - -',
    ],
  },
}

export const STEPS_PER_BAR = 8
export const stepSeconds = (tune: Tune) => 30 / tune.tempo

/** Plays one eighth note's worth of a tune. `step` counts up for ever. */
export function playStep(m: Mixer, tune: Tune, step: number, at: number) {
  const eighth = stepSeconds(tune)
  const bar = Math.floor(step / STEPS_PER_BAR)
  const beat = step % STEPS_PER_BAR
  const pass = Math.floor(bar / tune.melody.length)
  const bars = bar % tune.melody.length
  const t = at + (beat % 2 ? tune.swing * eighth : 0)
  const [root, ...chord] = tune.chords[bars].split(' ')

  // Every other time round, the lead rests for the A part so that it does not wear out its welcome.
  const resting = pass % 2 === 1 && bars < 8
  const line = tune.melody[bars].split(' ')
  if (!resting && line[beat] !== '-') {
    let length = 1
    while (line[beat + length] === '-') length++
    const from = pitch(line[beat])
    const seconds = Math.min(1.4, eighth * length + 0.25)
    tone(m, m.music, { at: t, from, seconds, level: 0.3, type: tune.lead })
    // A bright strike on top, like a mallet.
    tone(m, m.music, { at: t, from: from * 4, seconds: 0.07, level: 0.05 })
  }

  // Bass on the first and third beats, with a pick-up into the next bar.
  const low = pitch(root)
  if (beat === 0 || beat === 4)
    tone(m, m.music, { at: t, from: low, seconds: eighth * 3, level: 0.34, type: 'triangle', attack: 0.012 })
  if (beat === 7 && bar % 2) tone(m, m.music, { at: t, from: low * 1.5, seconds: eighth, level: 0.2, type: 'triangle' })

  // Soft chords rolling on the off-beats, busier while the lead rests.
  const notes = chord.map(pitch)
  if (beat % 2 || resting) {
    const from = notes[(beat >> (resting ? 0 : 1)) % notes.length]
    tone(m, m.music, {
      at: t,
      from: resting && beat % 4 > 1 ? from * 2 : from,
      seconds: 0.35,
      level: resting ? 0.15 : 0.11,
      type: 'triangle',
    })
  }
  if (beat % 2 === 0)
    hiss(m, m.music, { at: t, seconds: 0.04, level: beat % 4 ? 0.05 : 0.025, from: 7000, filter: 'highpass' })

  // Drums are always playing, but only heard when there is trouble.
  if (beat === 0 || beat === 4 || beat === 5) tone(m, m.drums, { at: t, from: 130, to: 45, seconds: 0.16, level: 0.65 })
  if (beat === 2 || beat === 6) hiss(m, m.drums, { at: t, seconds: 0.13, level: 0.3, from: 1900, q: 0.6 })
  hiss(m, m.drums, { at: t, seconds: 0.03, level: 0.1, from: 8000, filter: 'highpass' })
  if (beat % 2 === 0) tone(m, m.drums, { at: t, from: low * 2, seconds: eighth * 0.8, level: 0.12, type: 'sawtooth' })
}
