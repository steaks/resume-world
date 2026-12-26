import { islands } from '../data/islands'
import { landmarks } from '../data/landmarks'
import { useGame } from '../store'

/** Every treasure by island. Ones not found yet are silhouettes that say where to look. */
export function Treasures() {
  const collected = useGame((s) => s.collected)
  const thumbnails = useGame((s) => s.thumbnails)
  const openPanel = useGame((s) => s.openPanel)

  const shelves = islands.map((island) => {
    const here = landmarks.filter((l) => l.island === island.id)
    const found = here.filter((l) => collected.includes(l.id)).length
    return (
      <section key={island.id} className="shelf">
        <h3>
          {island.name} <span>{found === here.length ? 'Complete!' : `${found}/${here.length}`}</span>
        </h3>
        <div>
          {here.map((l) => {
            const have = collected.includes(l.id)
            return (
              <button
                key={l.id}
                className="treasure"
                disabled={!have}
                title={have ? l.item.description : undefined}
                onClick={() => openPanel(l.id)}
              >
                <img src={thumbnails[l.id]} alt="" />
                <b>{have ? l.item.name : '???'}</b>
                <small>{l.name}</small>
              </button>
            )
          })}
        </div>
      </section>
    )
  })

  return (
    <>
      <button className="soFar" onClick={() => openPanel(null)}>
        See the resume so far
      </button>
      {shelves}
    </>
  )
}
