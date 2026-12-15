import { SPRITES, type SpriteName } from '../render/sprites'

export function PixelSprite({ name, color, className }: { name: SpriteName; color: string; className?: string }) {
  return (
    <svg viewBox="0 0 8 8" className={className} fill={color} shapeRendering="crispEdges" aria-hidden>
      {SPRITES[name].flatMap((row, y) =>
        [...row].map((cell, x) => cell === 'X' && <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} />),
      )}
    </svg>
  )
}
