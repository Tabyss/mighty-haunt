import { HINT_COLORS } from '../game/constants'

const ENTRIES = [
  [HINT_COLORS.safe, 'safe'],
  [HINT_COLORS.three, '3 tiles'],
  [HINT_COLORS.two, '2 tiles'],
  [HINT_COLORS.one, '1 tile'],
]

export function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-2.5 gap-y-1 text-[7px] text-dim">
      {ENTRIES.map(([color, label]) => (
        <li key={label}>
          <i className="mr-1 inline-block size-2" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  )
}
