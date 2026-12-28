import { create } from 'zustand'
import { bugs } from './data/bugs'
import { islands } from './data/islands'
import { landmarks } from './data/landmarks'
import { npcs } from './data/npcs'
import { ducklings, grab } from './game/flock'
import { joinMatch, leaveMatch, match } from './game/tennis'
import { startClimb } from './game/climb'
import { arrive } from './game/road'
import { land, npcPositions, playerPosition } from './game/world'

/**
 * title -> playing -> opening (chest animation) -> banner ("You got...") -> panel -> playing.
 * The finale shows once, after reading the last undiscovered place.
 */
export type Phase =
  | 'title'
  | 'playing'
  | 'travelling'
  | 'fainted'
  | 'map'
  | 'treasures'
  | 'controls'
  | 'talking'
  | 'opening'
  | 'banner'
  | 'panel'
  | 'finale'

/** Set apart from the islands. */
type Place = 'highway' | 'wall'

interface GameState {
  phase: Phase
  /** Landmark whose chest is in reach. */
  nearby: string | null
  /** Character in reach. */
  nearbyNpc: string | null
  /** The conversation in progress. */
  talk: { npcId: string; lines: string[]; index: number } | null
  /** Characters the player has spoken to. */
  met: string[]
  /** Whether the open panel should return to the treasure collection. */
  browsing: boolean
  /** Pictures of the treasures, by landmark id. Filled in by Thumbnails.tsx. */
  thumbnails: Record<string, string>
  /** Landmark currently being opened or read. */
  active: string | null
  /** Landmarks whose item has been collected. */
  collected: string[]
  finaleSeen: boolean
  /** Whether the open panel is a chest's first reading. */
  firstRead: boolean
  /** What the player has done so far, and so no longer needs to be taught. */
  hasWalked: boolean
  hasRun: boolean
  hasAttacked: boolean
  /** Whether to show touch controls instead of keys. */
  touch: boolean
  hearts: number
  maxHearts: number
  /** Name of the last bug to hurt the player. */
  hurtBy: string | null
  /** Bugs squashed so far. */
  squashed: string[]
  /** Whether their mother has asked for help finding them. */
  ducklingsWanted: boolean
  ducklingsHome: number
  wonMatch: boolean
  /** Whether the player is in a tennis match. Rally.tsx keeps this in step with `match`. */
  inMatch: boolean
  /** Where the player has been sent for a game, if anywhere. */
  away: Place | null
  foundKeys: boolean
  foundHat: boolean
  /** Fastest climb, in seconds. */
  bestClimb: number | null
  /** Lost duckling in reach. */
  nearbyDuckling: number | null
  /** A short message at the bottom of the screen. */
  toast: string | null
  /** Name of the island the player is on. */
  area: string | null
  /** Whether music and effects are on. Remembered between visits. */
  sound: boolean
  /** Island the game was started on. */
  startedOn: string
  /** Leaves the title screen and lands on an island. */
  start: (island?: string) => void
  setNearby: (id: string | null) => void
  setNearbyNpc: (id: string | null) => void
  setNearbyDuckling: (i: number | null) => void
  squash: (bugId: string) => void
  /** Says how many ducklings are back in the pond. */
  ducklingHome: (count: number) => void
  winMatch: () => void
  /** The opponent asks whether to play on, after a win or a loss. */
  offerRematch: () => void
  /** Goes to a place, or back to whoever sent the player there. */
  travel: (to: Place | null) => void
  grabHat: (seconds: number) => void
  grabKeys: () => void
  hurt: (hearts: number, by: string) => void
  heal: (hearts: number) => void
  /** The one "action" button: does whatever makes sense in the current phase. */
  interact: () => void
  /** Opens the resume, at one landmark's entry if given. */
  openPanel: (id: string | null) => void
  enterArea: (name: string) => void
  toggleMap: () => void
  toggleTreasures: () => void
  toggleControls: () => void
  toggleSound: () => void
  close: () => void
}

const CHEST_ANIMATION_MS = 1700
/** The screen closes to a circle, then opens again somewhere else. Matches .iris in styles.css. */
const TRAVEL_MS = 1100
const STARTING_HEARTS = 5
/** Every this many chests adds a heart. */
export const CHESTS_PER_HEART = 4

/** What to say after reading a panel, if that was the last chest on its island. */
function islandFinished(landmarkId: string | null, collected: string[]) {
  const id = landmarks.find((l) => l.id === landmarkId)?.island
  const left = landmarks.filter((l) => !collected.includes(l.id))
  if (!id || left.some((l) => l.island === id)) return null
  const names = islands.filter((i) => left.some((l) => l.island === i.id)).map((i) => i.name)
  const done = islands.find((i) => i.id === id)!.name
  return `${done} complete! Next: cross the bridge to ${new Intl.ListFormat('en', { type: 'disjunction' }).format(names)}.`
}

const SOUND_KEY = 'resume-world-sound'
function savedSound() {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

/** The game being offered, once a conversation reaches its yes or no question. */
export function offeredGame({ talk }: Pick<GameState, 'talk'>) {
  if (!talk || talk.index < talk.lines.length - 1) return undefined
  return npcs.find((n) => n.id === talk.npcId)?.game
}

export const useGame = create<GameState>((set, get) => {
  const showToast = (toast: string) => {
    set({ toast })
    setTimeout(() => {
      if (get().toast === toast) set({ toast: null })
    }, 6000)
  }
  return {
    phase: 'title',
    nearby: null,
    nearbyNpc: null,
    talk: null,
    met: [],
    active: null,
    browsing: false,
    thumbnails: {},
    collected: [],
    finaleSeen: false,
    firstRead: false,
    hasRun: false,
    hasAttacked: false,
    hasWalked: false,
    touch: matchMedia('(pointer: coarse)').matches,
    hearts: STARTING_HEARTS,
    maxHearts: STARTING_HEARTS,
    hurtBy: null,
    squashed: [],
    ducklingsWanted: false,
    ducklingsHome: 0,
    wonMatch: false,
    inMatch: false,
    away: null,
    foundKeys: false,
    foundHat: false,
    bestClimb: null,
    nearbyDuckling: null,
    toast: null,
    area: null,
    startedOn: islands[0].id,
    sound: savedSound(),

    start: (island = islands[0].id) => {
      if (get().phase !== 'title') return
      land(island)
      set({ phase: 'playing', startedOn: island })
    },

    setNearby: (id) => {
      if (get().nearby !== id) set({ nearby: id })
    },

    setNearbyNpc: (id) => {
      if (get().nearbyNpc !== id) set({ nearbyNpc: id })
    },

    setNearbyDuckling: (i) => {
      if (get().nearbyDuckling !== i) set({ nearbyDuckling: i })
    },

    hurt: (amount, by) => {
      if (get().phase !== 'playing') return
      const hearts = Math.max(0, get().hearts - amount)
      set({ hearts, hurtBy: by, phase: hearts === 0 ? 'fainted' : 'playing' })
    },

    heal: (amount) => set((s) => ({ hearts: Math.min(s.maxHearts, s.hearts + amount) })),

    squash: (bugId) => {
      const { squashed } = get()
      if (squashed.includes(bugId)) return
      set({ squashed: [...squashed, bugId] })
      if (squashed.length + 1 === bugs.length) {
        showToast(`All ${bugs.length} bugs squashed. Ship it!`)
      }
    },

    ducklingHome: (count) => {
      set({ ducklingsHome: count })
      if (count < ducklings.length) return
      get().heal(get().maxHearts)
      showToast('Every duckling is home!')
    },

    winMatch: () => {
      set({ wonMatch: true })
      showToast('Game, set, match!')
    },

    offerRematch: () => {
      const question = match.won ? 'Do you want to play again?' : 'Do you want a rematch?'
      set({ phase: 'talking', talk: { npcId: match.side < 0 ? 'addie' : 'deuce', lines: [question], index: 0 } })
    },

    travel: (to) => {
      const { phase, away } = get()
      if (phase !== 'playing') return
      set({ phase: 'travelling' })
      setTimeout(() => {
        if (to === 'highway') arrive(playerPosition)
        else if (to === 'wall') startClimb(playerPosition)
        else {
          const sender = npcPositions.get(away === 'wall' ? 'cliff' : 'miles')!
          playerPosition.set(sender.x - 1.4, 0, sender.z + 0.6)
        }
        set({ away: to })
      }, TRAVEL_MS / 2)
      setTimeout(() => set({ phase: 'playing' }), TRAVEL_MS)
    },

    grabKeys: () => {
      set({ foundKeys: true })
      showToast('You got the keys!')
    },

    grabHat: (seconds) => {
      const { foundHat, bestClimb } = get()
      const best = bestClimb === null || seconds < bestClimb
      const time = `${seconds.toFixed(1)} seconds`
      showToast(!foundHat ? 'You got the hat!' : best ? `${time}. A new best!` : `${time}. So close!`)
      set({ foundHat: true, bestClimb: best ? seconds : bestClimb })
    },

    interact: () => {
      const { phase, nearby, nearbyNpc, nearbyDuckling, talk, met, collected } = get()
      if (phase === 'title') get().start()
      else if (phase === 'fainted') {
        land(get().startedOn)
        set({ phase: 'playing', hearts: get().maxHearts })
      } else if (phase === 'banner') set({ phase: 'panel' })
      else if (phase === 'talking' && talk) {
        if (talk.index === talk.lines.length - 1) {
          // Set when it is the opponent asking for another match. Closing forgets it.
          const { side } = match
          get().close()
          const game = npcs.find((n) => n.id === talk.npcId)!.game
          if (game === 'tennis') joinMatch(side || (talk.npcId === 'deuce' ? -1 : 1))
          if (game === 'highway' || game === 'wall') get().travel(game)
        }
        else set({ talk: { ...talk, index: talk.index + 1 } })
      } else if (phase === 'playing' && nearbyDuckling !== null) {
        grab(nearbyDuckling)
        set({ nearbyDuckling: null })
      } else if (phase === 'playing' && nearby) {
        if (collected.includes(nearby)) return get().openPanel(nearby)
        // Chests restore all hearts, and some add one.
        const grows = (collected.length + 1) % CHESTS_PER_HEART === 0
        const maxHearts = get().maxHearts + (grows ? 1 : 0)
        set({
          phase: 'opening',
          firstRead: true,
          active: nearby,
          collected: [...collected, nearby],
          maxHearts,
          hearts: maxHearts,
        })
        setTimeout(() => set({ phase: 'banner' }), CHEST_ANIMATION_MS)
      } else if (phase === 'playing' && nearbyNpc) {
        const npc = npcs.find((n) => n.id === nearbyNpc)!
        const { x, z } = playerPosition
        const lostDucklings = ducklings.filter((d) => d.mode === 'lost')
        const context = { collected, x, z, touch: get().touch, lostDucklings, wonMatch: get().wonMatch, foundKeys: get().foundKeys, foundHat: get().foundHat, bestClimb: get().bestClimb }
        const lines = typeof npc.lines === 'function' ? npc.lines(context) : npc.lines
        set({
          phase: 'talking',
          talk: { npcId: npc.id, lines, index: 0 },
          met: met.includes(npc.id) ? met : [...met, npc.id],
          ducklingsWanted: get().ducklingsWanted || npc.id === 'mother',
        })
      }
    },

    openPanel: (id) => {
      const { phase } = get()
      if (phase === 'playing' || phase === 'treasures') {
        set({ phase: 'panel', active: id, browsing: phase === 'treasures' })
      }
    },

    enterArea: (name) => {
      if (get().area !== name && get().phase === 'playing') set({ area: name })
    },

    toggleMap: () => {
      const { phase, away } = get()
      if (phase === 'playing' && !away) set({ phase: 'map' })
      else if (phase === 'map') set({ phase: 'playing' })
    },

    toggleSound: () => {
      const sound = !get().sound
      set({ sound })
      try {
        localStorage.setItem(SOUND_KEY, sound ? 'on' : 'off')
      } catch {
        // Storage can be blocked. The choice then lasts until the page closes.
      }
    },

    toggleTreasures: () => {
      const { phase } = get()
      if (phase === 'playing') set({ phase: 'treasures' })
      else if (phase === 'treasures') set({ phase: 'playing' })
    },

    toggleControls: () => {
      const { phase } = get()
      if (phase === 'playing') set({ phase: 'controls' })
      else if (phase === 'controls') set({ phase: 'playing' })
    },

    close: () => {
      const { phase, active, firstRead, collected, finaleSeen } = get()
      if (phase === 'playing' && get().away) return get().travel(null)
      if (phase === 'talking') {
        // They were asked for another match, and said no.
        if (match.state === 'over') leaveMatch()
        set({ phase: 'playing', talk: null })
      }
      if (phase === 'map' || phase === 'treasures' || phase === 'controls') set({ phase: 'playing' })
      if (phase === 'finale') set({ phase: 'playing' })
      if (phase !== 'panel') return
      if (get().browsing) return set({ phase: 'treasures', active: null, browsing: false })
      const finale = !finaleSeen && collected.length === landmarks.length
      const finished = !finale && firstRead ? islandFinished(active, collected) : null
      set({
        phase: finale ? 'finale' : 'playing',
        active: null,
        firstRead: false,
        finaleSeen: finaleSeen || finale,
      })
      if (finished) showToast(finished)
    },
  }
})
