import { useEffect, useRef } from 'react'
import { useGame } from '../store'

interface DialogProps {
  title: string
  dates?: string
  closeLabel?: string
  className?: string
  children: React.ReactNode
}

/** A modal card. Focus moves to its close button, unless something inside has already taken it. */
export function Dialog({ title, dates, closeLabel = 'Close', className = '', children }: DialogProps) {
  const close = useGame((s) => s.close)
  const closeButton = useRef<HTMLButtonElement>(null)
  /** Selecting text can end outside the card. That must not count as clicking there. */
  const pressedOutside = useRef(false)
  useEffect(() => {
    const button = closeButton.current!
    if (!button.closest('section')!.contains(document.activeElement)) button.focus({ preventScroll: true })
  }, [])

  return (
    <div
      className="backdrop"
      onPointerDown={(e) => (pressedOutside.current = e.target === e.currentTarget)}
      onClick={(e) => e.target === e.currentTarget && pressedOutside.current && close()}
    >
      <section className={`panel ${className}`} role="dialog" aria-modal="true" aria-labelledby="panel-title">
        <header>
          <div>
            <h2 id="panel-title">{title}</h2>
            {dates && <p>{dates}</p>}
          </div>
          <button ref={closeButton} onClick={close}>
            {closeLabel} <kbd>E</kbd>
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
