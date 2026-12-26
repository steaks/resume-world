import { useEffect, useRef } from 'react'
import { play } from '../audio'
import { islandById } from '../data/islands'
import { landmarks, type Landmark } from '../data/landmarks'
import { resumeOutline, resumeSection, type Section } from '../data/resume'
import { useGame } from '../store'
import { Inline } from './Inline'

/** Seconds before a new entry starts to appear, and between its lines. */
const WRITE_DELAY = 0.7
const LINE_GAP = 0.28
/** When the treasure lands on the page. Matches `.writing figure` in styles.css. */
const STAMP_AT = 0.5

/**
 * The resume, filled in as far as the player has got. Entries without a chest of their own,
 * and the skills, appear once everything else is there.
 */
export function ResumePage({ at, writing = false }: { at: string | null; writing?: boolean }) {
  const collected = useGame((s) => s.collected)
  const complete = useGame((s) => s.finaleSeen)
  const sheet = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const entry = sheet.current!.querySelector<HTMLElement>('[data-here]')
    if (entry) sheet.current!.scrollTop = entry.offsetTop - 70
    // So that the arrow keys scroll the page.
    sheet.current!.focus({ preventScroll: true })
  }, [])

  // The stamp and the pencil, in time with the animation.
  useEffect(() => {
    const section = landmarks.find((l) => l.id === at)?.section
    if (!writing || !section || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { dates, paragraphs, bullets } = resumeSection(section)
    const lines = (dates ? 2 : 1) + paragraphs.length + bullets.length
    const timers = Array.from({ length: lines }, (_, i) =>
      // Entries without dates leave a gap where they would be.
      setTimeout(() => play('pencil'), (WRITE_DELAY + (i && !dates ? i + 1 : i) * LINE_GAP) * 1000),
    )
    timers.push(setTimeout(() => play('stamp'), STAMP_AT * 1000))
    return () => timers.forEach(clearTimeout)
  }, [at, writing])

  const { title: name, paragraphs } = resumeSection('Steven Wexler')
  const [contact, profiles, ...taglines] = paragraphs
  return (
    <>
      <div className="filled">
        <div>
          <i style={{ width: `${(collected.length / landmarks.length) * 100}%` }} />
        </div>
        {collected.length} of {landmarks.length} filled in
      </div>
      <div className="sheet" ref={sheet} tabIndex={0} role="document" aria-label="Resume">
        <h1>{name}</h1>
        <p>{contact}</p>
        <p>
          <Inline text={profiles} />
        </p>
        {taglines.map((line) => (
          <p key={line} className="tagline">
            <Inline text={line.replace(/^\*|\*$/g, '')} />
          </p>
        ))}
        {resumeOutline.map(({ heading, entries }) => (
          <section key={heading}>
            <h2>{heading}</h2>
            {entries.length === 0 &&
              (complete ? (
                <Lines section={resumeSection(heading)} />
              ) : (
                <Blank section={resumeSection(heading)} note="Fills in once you have found everything else." />
              ))}
            {entries.map((title) => {
              const landmark = landmarks.find((l) => l.section === title)
              const section = resumeSection(title)
              if (!landmark) return complete && <Entry key={title} section={section} />
              if (!collected.includes(landmark.id)) {
                const island = islandById(landmark.island).name
                return (
                  <Blank key={title} section={section} note={`Open the chest at ${landmark.name}, on ${island}.`} />
                )
              }
              const here = landmark.id === at
              return <Entry key={title} section={section} landmark={landmark} here={here} writing={here && writing} />
            })}
          </section>
        ))}
      </div>
    </>
  )
}

interface EntryProps {
  section: Section
  landmark?: Landmark
  here?: boolean
  /** Plays the entry being written, line by line. */
  writing?: boolean
}

function Entry({ section, landmark, here, writing }: EntryProps) {
  const thumbnail = useGame((s) => landmark && s.thumbnails[landmark.id])
  return (
    <article className={writing ? 'entry writing' : 'entry'} data-here={here || undefined}>
      <div>
        <h3 style={{ animationDelay: `${WRITE_DELAY}s` }}>{section.title}</h3>
        {section.dates && (
          <p className="dates" style={{ animationDelay: `${WRITE_DELAY + LINE_GAP}s` }}>
            {section.dates}
          </p>
        )}
        <Lines section={section} start={WRITE_DELAY + LINE_GAP * 2} />
      </div>
      {landmark && (
        <figure>
          <img src={thumbnail} alt="" />
          <figcaption>{landmark.item.name}</figcaption>
        </figure>
      )}
    </article>
  )
}

function Lines({ section: { paragraphs, bullets }, start = 0 }: { section: Section; start?: number }) {
  const delay = (i: number) => ({ animationDelay: `${start + i * LINE_GAP}s` })
  return (
    <>
      {paragraphs.map((text, i) => (
        <p key={text} style={delay(i)}>
          <Inline text={text} />
        </p>
      ))}
      {bullets.length > 0 && (
        <ul>
          {bullets.map((text, i) => (
            <li key={text} style={delay(paragraphs.length + i)}>
              <Inline text={text} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** Empty lines, about as many as the real entry has, and where to go to fill them in. */
function Blank({ section, note }: { section: Section; note: string }) {
  const lines = Math.min(3, section.paragraphs.length + section.bullets.length)
  return (
    <div className="blank">
      <i style={{ width: `${30 + (section.title.length % 5) * 6}%`, height: 16 }} />
      {Array.from({ length: lines }, (_, i) => (
        <i key={i} style={{ width: `${92 - ((section.title.length + i * 7) % 5) * 9}%` }} />
      ))}
      <small>{note}</small>
    </div>
  )
}
