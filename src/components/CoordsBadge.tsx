import { squareOf } from '../game/coords'

/** which block (9x9 square) you are in, as x,y */
export function CoordsBadge({ x, y }: { x: number; y: number }) {
  const [bx, by] = squareOf(x, y)
  return (
    <div
      role="status"
      aria-label={`Block ${bx}, ${by}`}
      className="pointer-events-none absolute top-[max(01rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-left))] rounded-md border-2 border-dim bg-black/75 px-2 py-1.5 text-center"
    >
      <div className="text-[6px] text-dim md:text-[7px]">BLOCK (X,Y)</div>
      <div className="mt-0.5 text-[10px] md:text-[13px]">
        {bx},{by}
      </div>
    </div>
  )
}
