import type { Dispatch } from 'react'
import { ITEMS, ITEM_IDS } from '../game/items'
import type { Action, GameState } from '../game/types'
import { PixelSprite } from './PixelSprite'

export function BagPanel({ bag, cap, dispatch }: { bag: GameState['bag']; cap: number; dispatch: Dispatch<Action> }) {
  const owned = ITEM_IDS.filter((item) => bag[item] > 0)
  const count = owned.reduce((sum, item) => sum + bag[item], 0)

  return (
    <section aria-label="Bag" className="absolute right-0 bottom-full mb-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-lg border-3 border-dim bg-black/90 p-2.5">
      <h2 className="mb-2 flex justify-between text-[9px]">
        <span>BAG</span>
        <span className={count >= cap ? 'text-blood' : 'text-gold'}>
          {count}/{cap}
        </span>
      </h2>
      {owned.length === 0 && <p className="text-[8px] text-dim">Empty.</p>}
      <ul className="flex flex-col gap-1.5">
        {owned.map((item) => (
          <li key={item} className="flex items-center gap-1.5">
            <PixelSprite name={item} color={ITEMS[item].color} className="size-8 shrink-0" />
            <div className="min-w-0 flex-1 text-[8px]">
              <div>
                {ITEMS[item].name} x{bag[item]}
              </div>
              <div className="text-[7px] text-dim">{ITEMS[item].description}</div>
            </div>
            <button className="btn" onClick={() => dispatch({ type: 'useItem', item })}>
              Use
            </button>
            <button className="btn" aria-label={`Drop ${ITEMS[item].name}`} onClick={() => dispatch({ type: 'dropItem', item })}>
              Drop
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[7px] text-dim">Full bag? Chest items stay on the floor until you free a slot.</p>
    </section>
  )
}
