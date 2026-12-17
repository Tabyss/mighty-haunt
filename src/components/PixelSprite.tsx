import { SPRITES, type SpriteName } from '../render/sprites'
import { SPRITE_SIZE, forEachPixel } from '../render/spriteTools'

export function PixelSprite({ name, color, className }: { name: SpriteName; color: string; className?: string }) {
  const cells: React.ReactNode[] = []
  forEachPixel(SPRITES[name], (x, y) => cells.push(<rect key={`${x},${y}`} x={x} y={y} width={1} height={1} />))
  return (
    <svg viewBox={`0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}`} className={className} fill={color} shapeRendering="crispEdges" aria-hidden>
      {cells}
    </svg>
  )
}
