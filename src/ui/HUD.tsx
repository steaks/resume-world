import type { ReactNode } from 'react'
import resumeUrl from '../../resources/resume.pdf?url'
import { bugs } from '../data/bugs'
import { islands } from '../data/islands'
import { landmarks } from '../data/landmarks'
import { npcs } from '../data/npcs'
import { ducklings } from '../game/flock'
import { CHESTS_PER_HEART, useGame } from '../store'
import { Controls } from './Controls'
import { Dialog } from './Dialog'
import { KeyLessons } from './KeyLessons'
import { Treasures } from './Treasures'
import { IslandMap } from './IslandMap'
import { ResumePage } from './ResumePage'
import { TouchControls } from './TouchControls'

/** How to answer someone who offers a game. */
const answers = {
  tennis: { yes: 'Yes', no: 'No' },
  highway: { yes: 'Play', no: 'Not now' },
  wall: { yes: 'Yes', no: 'No' },
}

export function HUD() {
  const phase = useGame((s) => s.phase)
  const nearby = useGame((s) => s.nearby)
  const nearbyNpc = useGame((s) => s.nearbyNpc)
  const talk = useGame((s) => s.talk)
  const collected = useGame((s) => s.collected)
  const squashed = useGame((s) => s.squashed.length)
  const nearbyDuckling = useGame((s) => s.nearbyDuckling)
  const ducklingsWanted = useGame((s) => s.ducklingsWanted)
  const ducklingsHome = useGame((s) => s.ducklingsHome)
  const touch = useGame((s) => s.touch)
  const hearts = useGame((s) => s.hearts)
  const maxHearts = useGame((s) => s.maxHearts)
  const hurtBy = useGame((s) => s.hurtBy)
  const toggleTreasures = useGame((s) => s.toggleTreasures)
  const toggleControls = useGame((s) => s.toggleControls)
  const toggleMap = useGame((s) => s.toggleMap)
  const area = useGame((s) => s.area)
  const toast = useGame((s) => s.toast)
  const activeId = useGame((s) => s.active)
  const active = landmarks.find((l) => l.id === activeId)
  const interact = useGame((s) => s.interact)

  const away = useGame((s) => s.away)
  const close = useGame((s) => s.close)

  const speaker = npcs.find((n) => n.id === (talk?.npcId ?? nearbyNpc))

  const lastLine = talk?.index === (talk?.lines.length ?? 0) - 1
  const offering = lastLine && speaker?.game

  if (phase === 'title') return <Title />

  return (
    <>
      {touch && phase === 'playing' && <TouchControls />}
      <nav className="bar">
        <div className="items">
          <Hearts key={hearts} count={hearts} max={maxHearts} />
          <button className="progress" onClick={toggleTreasures}>
            <kbd>T</kbd> Treasures
            {islands.map((island) => {
              const here = landmarks.filter((l) => l.island === island.id)
              const found = here.filter((l) => collected.includes(l.id)).length
              return (
                <b key={island.id} className={island.name === area ? 'here' : undefined}>
                  {island.shortName} {found}/{here.length}
                </b>
              )
            })}
          </button>
          <span>
            Bugs {squashed}/{bugs.length}
          </span>
        </div>
        <div className="corner">
          {!touch && (
            <button className="help" aria-label="Help" title="Help (?)" onClick={toggleControls}>
              ?
            </button>
          )}
          <SoundButton />
          <ResumeLink label={touch ? 'Resume' : undefined} />
        </div>
      </nav>

      {phase === 'playing' && nearbyDuckling !== null && (
        <Prompt>
          <kbd>E</kbd> Pick up
        </Prompt>
      )}
      {phase === 'playing' && nearbyDuckling === null && nearby && (
        <Prompt>
          <kbd>E</kbd> {collected.includes(nearby) ? 'Read again' : 'Open chest'}
        </Prompt>
      )}
      {phase === 'playing' && nearbyDuckling === null && !nearby && speaker && (
        <Prompt>
          <kbd>E</kbd> Talk to {speaker.name.split(',')[0]}
        </Prompt>
      )}
      {phase === 'talking' && talk && speaker && (
        <div className="banner talk" role="status">
          <h2>{speaker.name}</h2>
          <p>{talk.lines[talk.index]}</p>
          <div className="replies">
            {offering && (
              <button className="no" onClick={close}>
                {answers[offering].no} <kbd>Esc</kbd>
              </button>
            )}
            <button onClick={interact}>
              {offering ? answers[offering].yes : lastLine ? 'Bye' : 'Next'} <kbd>E</kbd>
            </button>
          </div>
        </div>
      )}
      {phase === 'playing' && !touch && <KeyLessons hidden={!!(nearby || nearbyNpc || nearbyDuckling !== null || away === 'wall')} />}
      {/* Hidden, not removed, by dialogs: putting it back would announce the island again. */}
      {area && (
        <p key={area} className="area" role="status" style={{ visibility: phase === 'playing' ? undefined : 'hidden' }}>
          {area}
        </p>
      )}
      {phase === 'playing' && toast && (
        <p className="toast" role="status">
          {toast}
        </p>
      )}
      {phase === 'banner' && active && (
        <div className="banner" role="status">
          <h2>You got the {active.item.name}!</h2>
          <p>{active.item.description}</p>
          {collected.length % CHESTS_PER_HEART === 0 && <p>You also gained an extra heart.</p>}
          <button onClick={interact}>
            Add it to the resume <kbd>E</kbd>
          </button>
        </div>
      )}
      {phase === 'panel' && <Panel id={activeId} />}
      {phase === 'travelling' && <div className="iris" />}
      {phase === 'playing' && away && (
        <button className="leave" onClick={close}>
          <kbd>Esc</kbd> Leave
        </button>
      )}
      {phase === 'playing' && !away && (
        <button className="minimap" onClick={toggleMap} aria-label="Open the map">
          <IslandMap />
          <span>
            <kbd>M</kbd> Map
          </span>
        </button>
      )}
      {phase === 'map' && (
        <Dialog title="Map" className="mapPanel">
          <div className="mapFrame">
            <IslandMap full />
          </div>
          <ul className="legend">
            <li className="you">You</li>
            <li className="chest">Unopened chest</li>
            <li className="done">Opened</li>
            <li className="bug">Bug</li>
            {ducklingsWanted && ducklingsHome < ducklings.length && <li className="duckling">Lost duckling</li>}
          </ul>
        </Dialog>
      )}
      {phase === 'treasures' && (
        <Dialog title="Treasures" className="treasures">
          <Treasures />
        </Dialog>
      )}
      {phase === 'controls' && (
        <Dialog title="Controls" className="keyList">
          <Controls />
        </Dialog>
      )}
      {phase === 'fainted' && (
        <div className="banner" role="alert">
          <h2>{hurtBy} got you!</h2>
          <p>Your treasures and squashed bugs are safe. You'll wake up next to Pip.</p>
          <button onClick={interact}>
            Try again <kbd>E</kbd>
          </button>
        </div>
      )}
      {phase === 'finale' && <Finale />}
    </>
  )
}

/** Opens the chest or starts the conversation in reach. */
function Prompt({ children }: { children: ReactNode }) {
  const interact = useGame((s) => s.interact)
  return (
    <button
      className="prompt"
      onClick={interact}
      // There is no click while another finger is on the stick. Cancelling stops one landing on whatever appears next.
      onTouchEnd={(e) => {
        e.preventDefault()
        interact()
      }}
    >
      {children}
    </button>
  )
}

function Hearts({ count, max }: { count: number; max: number }) {
  return (
    <span className="hearts" role="img" aria-label={`${count} of ${max} hearts`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 24 22" className={i < count ? 'full' : undefined}>
          <path d="M12 20.5C5 15 2 11.6 2 7.6 2 4.5 4.3 2 7.2 2c2 0 3.9 1.2 4.8 3.2C12.9 3.2 14.8 2 16.8 2 19.7 2 22 4.5 22 7.6c0 4-3 7.4-10 12.9z" />
        </svg>
      ))}
    </span>
  )
}

/** The icon shows how things are now: waves for on, a cross for off. */
function SoundButton() {
  const sound = useGame((s) => s.sound)
  const toggleSound = useGame((s) => s.toggleSound)
  const label = sound ? 'Turn sound off' : 'Turn sound on'
  return (
    <button
      className="sound"
      aria-label={label}
      title={`${label} (N)`}
      onClick={(e) => {
        toggleSound()
        // Hand Space and Enter back to the game.
        e.currentTarget.blur()
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="speaker" d="M3 9v6h4l6 5V4L7 9z" />
        {sound ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13" /> : <path d="m16.5 9 5.5 6m0-6-5.5 6" />}
      </svg>
    </button>
  )
}

export function ResumeLink({ label = 'Just show me the resume' }: { label?: string }) {
  return (
    <a
      className="resume"
      href={resumeUrl}
      target="_blank"
      rel="noreferrer"
      // Hand Space and Enter back to the game.
      onClick={(e) => e.currentTarget.blur()}
    >
      {label}
    </a>
  )
}

export function Intro({ children }: { children: ReactNode }) {
  return (
    <main className="title">
      <h1>Steven Wexler</h1>
      {children}
    </main>
  )
}

function Title() {
  const start = useGame((s) => s.start)
  const touch = useGame((s) => s.touch)
  const sound = useGame((s) => s.sound)
  return (
    <Intro>
      <div className="actions">
        <button onClick={() => start()}>Start exploring</button>
        <ResumeLink />
        <SoundButton />
      </div>
      {/* Phones are often on silent, and a page cannot tell. */}
      {touch && sound && <p className="soundHint">🔊 Best with sound on</p>}
    </Intro>
  )
}

/** The resume, opened at one entry. Straight from a chest, it keeps the "You got..." header. */
function Panel({ id }: { id: string | null }) {
  const firstRead = useGame((s) => s.firstRead)
  const browsing = useGame((s) => s.browsing)
  const item = landmarks.find((l) => l.id === id)?.item
  const fresh = firstRead && !browsing && item
  return (
    <Dialog
      title={fresh ? `You got the ${item.name}!` : "Steven's resume"}
      dates={fresh ? item.description : undefined}
      className="cv"
    >
      <ResumePage at={id} writing={!!fresh} />
    </Dialog>
  )
}

function Finale() {
  return (
    <Dialog
      title="You filled in the whole resume!"
      dates="Thanks for playing. If you'd like to build something together, say hello."
      closeLabel="Keep wandering"
      className="cv"
    >
      <ResumePage at={null} />
    </Dialog>
  )
}
