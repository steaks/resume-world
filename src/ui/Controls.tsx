import { Fragment } from 'react'

const CONTROLS: [action: string, ...ways: string[][]][] = [
  ['Walk', ['Arrows'], ['W', 'A', 'S', 'D']],
  ['Run', ['Shift']],
  ['Attack', ['F']],
  ['Map', ['M']],
  ['Treasures', ['T']],
  ['Toggle sound', ['U']],
  ['Help', ['?']],
]

/** The keys worth knowing. E, Y, N and Esc are left out, because the screen says when to press them. Keep in step with input.ts and the README. */
export function Controls() {
  return (
    <dl>
      {CONTROLS.map(([action, ...ways]) => (
        <div key={action}>
          <dt>{action}</dt>
          <dd>
            {ways.map((keys, i) => (
              <Fragment key={keys[0]}>
                {i > 0 && 'or'}
                <span>
                  {keys.map((key) => (
                    <kbd key={key}>{key}</kbd>
                  ))}
                </span>
              </Fragment>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
