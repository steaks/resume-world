import { Fragment } from 'react'

const CONTROLS: [action: string, ...ways: string[][]][] = [
  ['Walk', ['Arrows'], ['W', 'A', 'S', 'D']],
  ['Run', ['Shift']],
  ['Attack', ['F']],
  ['Open a chest, talk or continue', ['E'], ['Enter']],
  ['Map', ['M']],
  ['Treasures', ['T']],
  ['Toggle sound', ['N']],
  ['Close', ['Esc'], ['E']],
  ['Help', ['?']],
]

/** Every key the game answers to. Keep in step with input.ts and the README. */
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
