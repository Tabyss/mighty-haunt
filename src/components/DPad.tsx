import type { Dispatch } from 'react'
import type { Action, Point } from '../game/types'

const ARROWS: { label: string; glyph: string; dir: Point; cell: string }[] = [
  { label: 'North', glyph: '▲', dir: [0, -1], cell: 'col-start-2 row-start-1' },
  { label: 'West', glyph: '◀', dir: [-1, 0], cell: 'col-start-1 row-start-2' },
  { label: 'South', glyph: '▼', dir: [0, 1], cell: 'col-start-2 row-start-2' },
  { label: 'East', glyph: '▶', dir: [1, 0], cell: 'col-start-3 row-start-2' },
]

const BUTTON = 'btn h-10 p-0! text-[11px]!'

/** arrow buttons, shown on touch screens only */
export function DPad({ dispatch }: { dispatch: Dispatch<Action> }) {
  return (
    <div className="hidden grid-cols-[repeat(3,48px)] justify-center gap-1.5 pointer-coarse:grid">
      {ARROWS.map(({ label, glyph, dir, cell }) => (
        <button key={label} className={`${BUTTON} ${cell}`} aria-label={label} onClick={() => dispatch({ type: 'move', dir })}>
          {glyph}
        </button>
      ))}
    </div>
  )
}
