import { squareOf, key } from '../game/coords'
import { computeScore, level } from '../game/engine'
import type { GameState } from '../game/types'
import { dangerLevel, getWorld } from '../game/world'
import type { SpriteName } from '../render/sprites'
import { PixelSprite } from './PixelSprite'

function Pips({ label, value, max, icon, color }: { label: string; value: number; max: number; icon: SpriteName; color: string }) {
  return (
    <div className="mt-1 flex items-start gap-1.5">
      <span className="w-11 shrink-0 text-[7px] text-dim md:w-13">{label}</span>
      <div className="grid grid-cols-[repeat(10,auto)] gap-0.5" role="img" aria-label={`${value} of ${max}`}>
        {Array.from({ length: max }, (_, i) =>
          i < value ? (
            <PixelSprite key={i} name={icon} color={color} className="size-3 md:size-3.5" />
          ) : (
            <span key={i} className="flex size-3 items-center justify-center md:size-3.5">
              <span className="size-1 bg-[#777]" />
            </span>
          ),
        )}
      </div>
    </div>
  )
}

/** floating stats, drawn over the full-screen map */
export function StatusPanel({ state }: { state: GameState }) {
  const [cx, cy] = squareOf(state.x, state.y)
  const hasKey = !!state.keys[key(cx, cy)]
  return (
    <div className="pointer-events-none absolute top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 rounded-lg border-3 border-dim bg-black/75 p-2 max-md:top-[calc(3.2rem+env(safe-area-inset-top,0px))] md:p-2.5">
      <h1 className="text-[9px] leading-normal md:text-[12px]">{getWorld(state.seed).name(cx, cy)}</h1>
      <Pips label="HP" value={state.hp} max={state.maxHp} icon="heart" color="#fff" />
      <Pips label="LEVEL" value={level(state)} max={10} icon="star" color="#ffe66d" />
      <Pips label="AREA" value={dangerLevel(cx, cy)} max={10} icon="skull" color="#e0303f" />
      <p className="mt-1.5 flex items-center gap-1.5 text-[7px]">
        <PixelSprite name="key" color={hasKey ? '#ffe66d' : '#555'} className="size-3.5 shrink-0" />
        <span className={hasKey ? 'text-gold' : 'text-dim'}>{hasKey ? 'Key found: exits open' : 'Defeat the boss for the key'}</span>
      </p>
      <p className="mt-1 text-[7px] text-gold">
        Score {computeScore(state)} · {state.steps} steps{state.poison > 0 && ' · POISONED'}
      </p>
    </div>
  )
}
