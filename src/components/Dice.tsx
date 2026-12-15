/** pip positions on a 3x3 grid (indexes 0-8) */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

export function Dice({ value, label }: { value: number; label: string }) {
  return (
    <figure className="flex flex-col items-center gap-1.5">
      <div role="img" aria-label={`${label}: ${value}`} className="grid size-14 grid-cols-3 grid-rows-3 place-items-center rounded-lg bg-white p-1.5">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className={`size-2.5 ${PIPS[value].includes(i) ? 'bg-black' : ''}`} />
        ))}
      </div>
      <figcaption className="text-[7px] text-dim">{label}</figcaption>
    </figure>
  )
}
