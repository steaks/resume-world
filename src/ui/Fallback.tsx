import { Component, type ReactNode } from 'react'
import { Intro, ResumeLink } from './HUD'

/** If the game cannot run, most likely because the browser has no WebGL, the resume is still one click away. */
export class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Intro>
        <p>The 3D world could not start in this browser, but the resume works everywhere.</p>
        <div className="actions">
          <ResumeLink />
        </div>
      </Intro>
    )
  }
}
